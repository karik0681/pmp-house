import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CONTAINER_DIMENSIONS,
  CUTAWAY_CALLOUTS,
  JOINT_CALLOUTS,
  VIEW_PRESETS,
  type JointCalloutDef,
  type ProjectedLabel,
  type ViewPresetId,
} from '../types/container';
import { buildModularContainer } from './containerBuilder';
import { createContainerMaterials } from './materials';
import { createProceduralTextures } from './textures';

export interface SceneProjectionSnapshot {
  dimensions: ProjectedLabel[];
  jointHotspot: ProjectedLabel | null;
  jointCallouts: ProjectedLabel[];
  cutawayCallouts: ProjectedLabel[];
  viewportWidth: number;
  viewportHeight: number;
}

interface ContainerViewportProps {
  activeView: ViewPresetId;
  viewRequestNonce: number;
  showDimensions: boolean;
  doorOpen: boolean;
  interiorLight: boolean;
  showJointLabels: boolean;
  cutawayPosition: number;
  roofMm: number;
  showCutawayLabels: boolean;
  onProjectionUpdate: (snapshot: SceneProjectionSnapshot) => void;
  onToggleInteriorLight?: () => void;
  onUserInteract?: () => void;
}

// Reusable math objects outside render loop (zero GC churn)
const _projVec = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function ContainerViewport({
  activeView,
  viewRequestNonce,
  showDimensions,
  doorOpen,
  interiorLight,
  showJointLabels,
  cutawayPosition,
  roofMm,
  showCutawayLabels,
  onProjectionUpdate,
  onToggleInteriorLight,
  onUserInteract,
}: ContainerViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store reactive props in refs so WebGL scene never tears down on UI updates
  const propsRef = useRef({
    activeView,
    viewRequestNonce,
    showDimensions,
    doorOpen,
    interiorLight,
    showJointLabels,
    cutawayPosition,
    roofMm,
    showCutawayLabels,
    onProjectionUpdate,
    onToggleInteriorLight,
    onUserInteract,
  });
  propsRef.current = {
    activeView,
    viewRequestNonce,
    showDimensions,
    doorOpen,
    interiorLight,
    showJointLabels,
    cutawayPosition,
    roofMm,
    showCutawayLabels,
    onProjectionUpdate,
    onToggleInteriorLight,
    onUserInteract,
  };

  const sceneApiRef = useRef<{
    setDimensionsVisible: (v: boolean) => void;
    setInteriorLight: (on: boolean) => void;
    triggerViewTransition: (view: ViewPresetId) => void;
    wake: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Scene & horizon fog (slightly warmer, deeper slate-greige studio backdrop for crisp contrast against white panels)
    const scene = new THREE.Scene();
    const bgHex = 0xbec5cc;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 26, 70);

    // Studio environment reflections: RoomEnvironment + soft bright sky cards so windows reflect naturally!
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envSkyMat = new THREE.MeshBasicMaterial({ color: '#DDEEFF' });
    const envCloudMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    const skyPanel1 = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), envSkyMat);
    skyPanel1.position.set(0, 6, 12);
    skyPanel1.lookAt(0, 0, 0);
    const skyPanel2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), envCloudMat);
    skyPanel2.position.set(-10, 5, 10);
    skyPanel2.lookAt(0, 0, 0);
    const skyPanel3 = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), envSkyMat);
    skyPanel3.position.set(10, 5, 8);
    skyPanel3.lookAt(0, 0, 0);
    roomEnv.add(skyPanel1, skyPanel2, skyPanel3);

    const envTarget = pmremGenerator.fromScene(roomEnv, 0.035);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 1.05;
    [skyPanel1, skyPanel2, skyPanel3].forEach((p) => p.geometry.dispose());
    envSkyMat.dispose();
    envCloudMat.dispose();
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.08, 120);
    const startPreset = VIEW_PRESETS[propsRef.current.activeView];
    // Adjust hero distance slightly on portrait/mobile viewports so full 7m container fits comfortably
    const aspectFit = width / height < 0.85 ? Math.min(2.1, 1.3 / (width / height)) : width / height < 1.1 ? 1.18 : 1.0;
    camera.position.set(
      startPreset.position[0] * aspectFit,
      startPreset.position[1] * (aspectFit > 1.2 ? 1.15 : 1),
      startPreset.position[2] * aspectFit
    );

    // Controls (mouse + touch)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(startPreset.target[0], startPreset.target[1], startPreset.target[2]);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enableRotate = true;
    controls.enableZoom = true;
    // Embedded in the site: a plain wheel or a vertical swipe scrolls the page, Ctrl + wheel (or pinch) zooms the model
    const passWheel = (e: WheelEvent) => { if (window.parent !== window && !e.ctrlKey) e.stopPropagation(); };
    window.addEventListener('wheel', passWheel, { capture: true, passive: true });
    if (window.parent !== window && window.matchMedia('(pointer: coarse)').matches) renderer.domElement.style.touchAction = 'pan-y';
    controls.enablePan = true;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 0.92;
    controls.panSpeed = 0.72;
    controls.minDistance = 0.52;
    controls.maxDistance = 30;
    controls.minPolarAngle = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.025;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.update();

    // Balanced 3-point warm/cool architectural lighting rig with strong grounding shadows
    const hemiLight = new THREE.HemisphereLight('#C9D9EC', '#7C7A72', 0.68);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF1DA', 2.35);
    keyLight.position.set(7.8, 10.5, 6.8);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.width = 2048;
      keyLight.shadow.mapSize.height = 2048;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 28;
      const d = 5.9;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.018;
    }
    scene.add(keyLight);

    const fillRimLight = new THREE.DirectionalLight('#C2D6EC', 0.72);
    fillRimLight.position.set(-9.0, 5.5, -7.0);
    scene.add(fillRimLight);

    // Subtle upward concrete-bounce light so the underside galvanized pocket & screws match Photo 4
    const underBounceLight = new THREE.DirectionalLight('#EBF0F4', 0.78);
    underBounceLight.position.set(4.5, -3.5, 4.2);
    scene.add(underBounceLight);

    const macroFill = new THREE.DirectionalLight('#FFF8EE', 0.48);
    macroFill.position.set(5.5, 2.2, 4.8);
    scene.add(macroFill);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxTop = new THREE.RectAreaLight('#FFFFFF', 2.0, 9.0, 4.0);
      softboxTop.position.set(0, 6.8, 3.0);
      softboxTop.lookAt(0, 1.3, 0);
      scene.add(softboxTop);
    }

    // Single persistent local clipping plane for the architectural "Разрез" mode
    // Parked far outside the container (+50 m) during exterior views so zero shader recompilation occurs on switch
    const cutPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 50);

    // Procedural PBR textures, materials & modular container
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const materials = createContainerMaterials(textures, isSoftwareGl);
    materials.setClipPlane(cutPlane);
    materials.setInteriorLight(propsRef.current.interiorLight);

    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}logo-sign.png`, (tex) => {
      if (disposed) return tex.dispose();
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      materials.signLogo.map = tex;
      materials.signLogo.opacity = 1;
      materials.signLogo.needsUpdate = true;
      requestRender();
    });

    const containerModel = buildModularContainer(materials, isSoftwareGl);
    containerModel.electrical.setClipPlane(cutPlane);
    containerModel.electrical.setSwitchOn(propsRef.current.interiorLight);
    containerModel.dimensionsGroup.visible =
      propsRef.current.showDimensions &&
      propsRef.current.activeView !== 'joint' &&
      propsRef.current.activeView !== 'cutaway';
    containerModel.interiorPointLight.intensity = propsRef.current.interiorLight ? 5.2 : 0.0;
    containerModel.interiorPointLightRear.intensity = propsRef.current.interiorLight ? 4.6 : 0.0;
    scene.add(containerModel.root);

    // Warmer architectural concrete ground plane for clear contrast against light container panels & blocks
    const groundGeo = new THREE.PlaneGeometry(140, 140);
    const groundMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#B4B3AC'),
      map: textures.concreteAlbedo,
      roughnessMap: textures.concreteRoughness,
      roughness: 0.94,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    scene.add(ground);

    // Subtle darker concrete plinth pad beneath the container footprint
    const padGeo = new THREE.PlaneGeometry(9.2, 5.2);
    const padMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#989A95'),
      roughness: 0.90,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.002;
    pad.receiveShadow = true;
    scene.add(pad);

    const contactGeo = new THREE.PlaneGeometry(8.1, 4.0);
    const contactMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const contactPlane = new THREE.Mesh(contactGeo, contactMat);
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.006;
    scene.add(contactPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animated transition state
    let transitionActive = false;
    let doorAngle = propsRef.current.doorOpen ? -1.24 : 0;
    let jointModeMix = propsRef.current.activeView === 'joint' ? 1 : 0;
    const minCutX = -CONTAINER_DIMENSIONS.length / 2 + 0.35;
    const maxCutX = CONTAINER_DIMENSIONS.length / 2 - 0.35;
    const cutPosToX = (pos: number) =>
      THREE.MathUtils.clamp(-CONTAINER_DIMENSIONS.length / 2 + pos * CONTAINER_DIMENSIONS.length, minCutX, maxCutX);
    let cutXCurrent = cutPosToX(propsRef.current.cutawayPosition);
    let lastTime = performance.now();
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastProjectionKey = '';

    // Smallest distance at which the whole container (and its dimension labels) stays inside the free area
    const fitCam = new THREE.PerspectiveCamera(camera.fov, 1, 0.08, 200);
    const fitShift = new THREE.Vector3();
    const fitFactor = (view: ViewPresetId, vw: number, vh: number, compact: boolean): number => {
      const hl = CONTAINER_DIMENSIONS.length / 2;
      const hw = CONTAINER_DIMENSIONS.width / 2;
      const top = CONTAINER_DIMENSIONS.blockHeight + CONTAINER_DIMENSIONS.height + 0.1;
      const right = view === 'cutaway' ? cutPosToX(propsRef.current.cutawayPosition) : hl;
      const points: Array<{ p: THREE.Vector3; mx: number; my: number }> = [];
      for (const x of [-hl, right]) for (const y of [0, top]) for (const z of [-hw, hw]) {
        points.push({ p: new THREE.Vector3(x, y, z), mx: 10, my: 4 });
      }
      if (view !== 'cutaway' && propsRef.current.showDimensions) {
        for (const [id, a] of Object.entries(containerModel.dimensionAnchors)) {
          const p = a.getWorldPosition(new THREE.Vector3());
          if (id === 'width') p.x = Math.abs(p.x) * (_goalPos.x < -0.5 ? -1 : 1);
          points.push({ p, mx: compact ? 16 : 42, my: 14 });
        }
      }
      const padTop = 44;
      const padBottom = compact ? 12 : 128;
      fitCam.aspect = vw / vh;
      fitCam.updateProjectionMatrix();
      const dir = _goalPos.clone().sub(_goalTarget);
      const v = new THREE.Vector3();
      let minX = 0, maxX = 0, minY = 0, maxY = 0;
      for (let f = compact || view === 'cutaway' ? 0.5 : 1; f < 3.2; f += 0.02) {
        fitCam.position.copy(_goalTarget).addScaledVector(dir, f);
        fitCam.lookAt(_goalTarget);
        fitCam.updateMatrixWorld();
        minX = minY = Infinity;
        maxX = maxY = -Infinity;
        const ok = points.map(({ p, mx, my }) => {
          v.copy(p).project(fitCam);
          const x = (v.x * 0.5 + 0.5) * vw;
          const y = (-v.y * 0.5 + 0.5) * vh;
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
          return v.z < 1 && x >= mx && x <= vw - mx && y >= padTop + my && y <= vh - padBottom - my;
        }).every(Boolean);
        if (ok) {
          // how far the picture is from the middle of the free area, in world units of the camera plane
          const unit = (2 * dir.length() * f * Math.tan(THREE.MathUtils.degToRad(fitCam.fov / 2))) / vh;
          fitShift.set(((minX + maxX) / 2 - vw / 2) * unit, (vh - padBottom + padTop - minY - maxY) * 0.5 * unit, 0);
          fitShift.applyQuaternion(fitCam.quaternion);
          return f;
        }
      }
      return 1.5;
    };

    let goalView: ViewPresetId = propsRef.current.activeView;
    let userMoved = false;
    const setCameraGoal = (view: ViewPresetId, instant = false) => {
      goalView = view;
      userMoved = false;
      const preset = VIEW_PRESETS[view];
      const vw = container.clientWidth || width;
      const vh = container.clientHeight || height;
      const compact = vw < 640;
      _goalTarget.set(preset.target[0], preset.target[1], preset.target[2]);
      _goalPos.set(preset.position[0], preset.position[1], preset.position[2]);
      let f = view === 'joint' ? (compact ? 1.12 : 1) : fitFactor(view, vw, vh, compact);
      if (view === 'cutaway') {
        // the cut is the main picture: centre it and let it fill the free area
        for (let i = 0; i < 6; i++) {
          _goalTarget.add(fitShift);
          _goalPos.add(fitShift);
          f = fitFactor(view, vw, vh, compact);
        }
      }
      _goalPos.sub(_goalTarget).multiplyScalar(f).add(_goalTarget);
      if (instant) {
        camera.position.copy(_goalPos);
        controls.target.copy(_goalTarget);
        transitionActive = false;
      } else {
        transitionActive = true;
      }
      requestRender();
    };

    const projectWorldPoint = (
      obj: THREE.Object3D,
      vw: number,
      vh: number
    ): { x: number; y: number; visible: boolean } => {
      obj.getWorldPosition(_worldPos);
      _projVec.copy(_worldPos).project(camera);
      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const x = (_projVec.x * 0.5 + 0.5) * vw;
      const y = (-_projVec.y * 0.5 + 0.5) * vh;
      const inBounds = x >= -40 && x <= vw + 40 && y >= -40 && y <= vh + 40;
      return { x: Math.round(x), y: Math.round(y), visible: inFront && inBounds };
    };

    const buildColumnCallouts = (
      defs: JointCalloutDef[],
      anchors: Record<string, THREE.Object3D>,
      vw: number,
      vh: number
    ): ProjectedLabel[] => {
      const out: ProjectedLabel[] = [];
      const compact = vw < 768;
      const minY = compact ? 92 : 104;
      const maxY = vh - (compact ? 176 : 162);
      const minGap = compact ? 50 : 62;
      const cardW = compact ? 148 : 238;

      type RawItem = {
        def: JointCalloutDef;
        ax: number;
        ay: number;
        visible: boolean;
      };
      const raw: RawItem[] = [];
      defs.forEach((def) => {
        const anchor = anchors[def.id];
        if (!anchor) return;
        const pt = projectWorldPoint(anchor, vw, vh);
        raw.push({ def, ax: pt.x, ay: pt.y, visible: pt.visible });
      });

      const layoutColumn = (items: RawItem[], side: 'left' | 'right') => {
        // Sort monotonically by screen anchor Y so leader lines inside a column NEVER cross
        items.sort((a, b) => a.ay - b.ay);
        if (items.length === 0) return;

        // Distribute Y positions with strict minimum spacing & clamped viewport bounds
        const ys = items.map((it) => Math.max(minY, Math.min(maxY, it.ay)));
        for (let i = 1; i < ys.length; i++) {
          if (ys[i] < ys[i - 1] + minGap) {
            ys[i] = ys[i - 1] + minGap;
          }
        }
        if (ys[ys.length - 1] > maxY) {
          const overflow = ys[ys.length - 1] - maxY;
          for (let i = ys.length - 1; i >= 0; i--) {
            ys[i] = Math.max(minY, ys[i] - overflow);
            if (i < ys.length - 1 && ys[i] > ys[i + 1] - minGap) {
              ys[i] = ys[i + 1] - minGap;
            }
          }
        }

        const minAx = Math.min(...items.map((i) => i.ax));
        const maxAx = Math.max(...items.map((i) => i.ax));
        const margin = compact ? 12 : 24;
        const colX = !compact && propsRef.current.activeView === 'cutaway'
          ? side === 'left' ? cardW + margin : vw - cardW - margin
          : side === 'left'
            ? Math.max(cardW + margin, Math.min(vw * 0.34, minAx - (compact ? 24 : 52)))
            : Math.min(vw - cardW - margin, Math.max(vw * 0.66, maxAx + (compact ? 24 : 52)));

        items.forEach((it, idx) => {
          const ly = Math.round(ys[idx]);
          const lx = Math.round(colX);
          const kneeX = Math.round(side === 'left' ? lx + 14 : lx - 14);
          out.push({
            id: it.def.id,
            text: `${it.def.index}. ${it.def.title}`,
            subtext: it.def.note,
            anchorX: it.ax,
            anchorY: it.ay,
            kneeX,
            kneeY: ly,
            x: lx,
            y: ly,
            side,
            visible: it.visible,
          });
        });
      };

      layoutColumn(
        raw.filter((r) => r.def.side === 'left'),
        'left'
      );
      layoutColumn(
        raw.filter((r) => r.def.side === 'right'),
        'right'
      );
      return out;
    };

    const emitProjections = () => {
      const vw = container.clientWidth || width;
      const vh = container.clientHeight || height;
      const {
        showDimensions: dimOn,
        activeView: view,
        showJointLabels: jlOn,
        showCutawayLabels: clOn,
      } = propsRef.current;

      const dimensions: ProjectedLabel[] = [];
      if (dimOn && view !== 'joint' && view !== 'cutaway') {
        const lPt = projectWorldPoint(containerModel.dimensionAnchors.length, vw, vh);
        const wPt = projectWorldPoint(containerModel.dimensionAnchors.width, vw, vh);
        const hPt = projectWorldPoint(containerModel.dimensionAnchors.height, vw, vh);
        dimensions.push(
          { id: 'length', text: '7 000 mm', x: lPt.x, y: lPt.y, visible: lPt.visible },
          { id: 'width', text: '3 000 mm', x: wPt.x, y: wPt.y, visible: wPt.visible },
          { id: 'height', text: '2 567 mm', x: hPt.x, y: hPt.y, visible: hPt.visible }
        );
      }

      let jointHotspot: ProjectedLabel | null = null;
      if (view !== 'joint' && view !== 'cutaway') {
        const hs = projectWorldPoint(containerModel.jointHotspotAnchor, vw, vh);
        jointHotspot = {
          id: 'joint-hotspot',
          text: 'Detail spoje',
          x: hs.x,
          y: hs.y,
          visible: hs.visible && (camera.position.z > CONTAINER_DIMENSIONS.width / 2 || camera.position.x > CONTAINER_DIMENSIONS.length / 2) && hs.x > 60 && hs.x < vw - 60 && hs.y > 60 && hs.y < vh - 90,
        };
      }

      const jointCallouts: ProjectedLabel[] =
        view === 'joint' && jlOn && jointModeMix > 0.35
          ? buildColumnCallouts(JOINT_CALLOUTS, containerModel.joint.anchors, vw, vh)
          : [];

      const cutawayAnchors: Record<string, THREE.Object3D> = {
        ...containerModel.cutaway.anchors,
        electrical: containerModel.electrical.electricalAnchor,
      };
      const cutawayCallouts: ProjectedLabel[] =
        view === 'cutaway' && clOn
          ? buildColumnCallouts(CUTAWAY_CALLOUTS, cutawayAnchors, vw, vh)
          : [];

      const key =
        dimensions.map((d) => `${d.x},${d.y},${d.visible}`).join('|') +
        '#' +
        (jointHotspot ? `${jointHotspot.x},${jointHotspot.y},${jointHotspot.visible}` : '') +
        '#' +
        jointCallouts
          .map((c) => `${c.anchorX},${c.anchorY},${c.kneeX},${c.x},${c.y},${c.visible}`)
          .join('|') +
        '#' +
        cutawayCallouts
          .map((c) => `${c.anchorX},${c.anchorY},${c.kneeX},${c.x},${c.y},${c.visible}`)
          .join('|');

      if (key !== lastProjectionKey) {
        lastProjectionKey = key;
        propsRef.current.onProjectionUpdate({
          dimensions,
          jointHotspot,
          jointCallouts,
          cutawayCallouts,
          viewportWidth: vw,
          viewportHeight: vh,
        });
      }
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMoreFrames = false;

        // Smooth camera preset transition
        if (transitionActive) {
          const dampSpeed = isSoftwareGl ? 18 : 6.2;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _goalPos.x, dampSpeed, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _goalPos.y, dampSpeed, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _goalPos.z, dampSpeed, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _goalTarget.x, dampSpeed, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _goalTarget.y, dampSpeed, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _goalTarget.z, dampSpeed, delta);

          const distPos = camera.position.distanceTo(_goalPos);
          const distTgt = controls.target.distanceTo(_goalTarget);
          if (distPos < 0.012 && distTgt < 0.008) {
            camera.position.copy(_goalPos);
            controls.target.copy(_goalTarget);
            transitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        // Smooth door swing
        const targetDoorAngle = propsRef.current.doorOpen ? -1.24 : 0;
        if (Math.abs(doorAngle - targetDoorAngle) > 0.004) {
          doorAngle = THREE.MathUtils.damp(doorAngle, targetDoorAngle, 6.5, delta);
          containerModel.doorPivot.rotation.y = doorAngle;
          needsMoreFrames = true;
        } else if (doorAngle !== targetDoorAngle) {
          doorAngle = targetDoorAngle;
          containerModel.doorPivot.rotation.y = doorAngle;
        }

        // Smooth schematic joint mode reveal
        const targetModeMix = propsRef.current.activeView === 'joint' ? 1 : 0;
        if (Math.abs(jointModeMix - targetModeMix) > 0.005) {
          jointModeMix = THREE.MathUtils.damp(jointModeMix, targetModeMix, 6.5, delta);
          needsMoreFrames = true;
        } else {
          jointModeMix = targetModeMix;
        }

        containerModel.joint.setState(jointModeMix);
        // Strictly solid continuous walls on main views; cutaway corner joint ONLY in joint mode;
        // architectural cross-section ("Разрез") clipping plane ONLY in cutaway mode
        const inJointMode = propsRef.current.activeView === 'joint';
        const inCutawayMode = propsRef.current.activeView === 'cutaway';

        const targetCutX = cutPosToX(propsRef.current.cutawayPosition);
        if (Math.abs(cutXCurrent - targetCutX) > 0.003) {
          cutXCurrent = THREE.MathUtils.damp(cutXCurrent, targetCutX, 11.0, delta);
          needsMoreFrames = true;
        } else {
          cutXCurrent = targetCutX;
        }

        containerModel.setCutawayVisible(inJointMode);
        containerModel.cutaway.setVisible(inCutawayMode);
        containerModel.dimensionsGroup.visible =
          propsRef.current.showDimensions && !inJointMode && !inCutawayMode;

        if (inCutawayMode) {
          cutPlane.constant = cutXCurrent;
          containerModel.cutaway.setCutX(cutXCurrent);
          containerModel.cutaway.setRoofMm(propsRef.current.roofMm);
        } else {
          cutPlane.constant = 50;
        }

        // Toggle concrete blocks cleanly so none float past the cutaway cross-section plane
        containerModel.blocksGroup.children.forEach((child) => {
          if (child.name === 'JointCornerBlock' || child.name === 'JointCornerBlockShadow') {
            child.visible = !inJointMode && (!inCutawayMode || child.position.x <= cutXCurrent + 0.14);
          } else {
            child.visible = !inCutawayMode || child.position.x <= cutXCurrent + 0.14;
          }
        });

        // Allow orbiting freely underneath the corner joint (Photo 4 angle) without ground plane clipping
        controls.maxPolarAngle = inJointMode ? Math.PI * 0.78 : Math.PI / 2 - 0.025;
        ground.visible = !inJointMode;
        pad.visible = !inJointMode;
        contactPlane.visible = !inJointMode;
        containerModel.blocksGroup.visible = !inJointMode;

        controls.update();
        containerModel.setWidthSide(camera.position.x < -0.5 ? -1 : 1);
        renderer.render(scene, camera);
        emitProjections();

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    // Cancel camera preset transitions on manual drag/zoom so controls never fight the user
    const onControlStart = () => {
      transitionActive = false;
      userMoved = true;
      propsRef.current.onUserInteract?.();
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Clickable 3D wall light switch inside the cutaway interior
    let pointerDownX = 0;
    let pointerDownY = 0;
    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (propsRef.current.activeView !== 'cutaway') return;
      if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObject(containerModel.electrical.switchHitMesh, false);
      if (hits.length > 0) {
        propsRef.current.onToggleInteriorLight?.();
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize handling
    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const vw = Math.max(container.clientWidth, 1);
      const vh = Math.max(container.clientHeight, 1);
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
      renderer.setSize(vw, vh);
      if (!userMoved) setCameraGoal(goalView);
      requestRender();
    });
    resizeObserver.observe(container);

    // Expose imperative handles
    sceneApiRef.current = {
      setDimensionsVisible: (v: boolean) => {
        containerModel.dimensionsGroup.visible = v;
        lastProjectionKey = '';
        requestRender();
      },
      setInteriorLight: (on: boolean) => {
        materials.setInteriorLight(on);
        containerModel.electrical.setSwitchOn(on);
        containerModel.interiorPointLight.intensity = on ? 5.2 : 0.0;
        containerModel.interiorPointLightRear.intensity = on ? 4.6 : 0.0;
        requestRender();
      },
      triggerViewTransition: (view: ViewPresetId) => {
        setCameraGoal(view);
      },
      wake: () => {
        lastProjectionKey = '';
        requestRender();
      },
    };

    // Initial render
    setCameraGoal(propsRef.current.activeView, true);

    return () => {
      disposed = true;
      sceneApiRef.current = null;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      containerModel.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      padGeo.dispose();
      padMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      materials.dispose();
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Forward reactive UI prop changes into the mounted Three.js scene
  useEffect(() => {
    sceneApiRef.current?.setDimensionsVisible(showDimensions);
  }, [showDimensions]);

  useEffect(() => {
    sceneApiRef.current?.setInteriorLight(interiorLight);
  }, [interiorLight]);

  useEffect(() => {
    if (viewRequestNonce > 0) {
      sceneApiRef.current?.triggerViewTransition(activeView);
    }
  }, [activeView, viewRequestNonce]);

  useEffect(() => {
    sceneApiRef.current?.wake();
  }, [doorOpen, showJointLabels, cutawayPosition, roofMm, showCutawayLabels]);

  if (contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#E5EAEF] p-6 text-center">
        <div className="max-w-sm border border-[#14191F]/15 bg-[#F8FAFC] p-6">
          <h2 className="text-base font-semibold text-[#14191F]">
            Nepodařilo se spustit 3D náhled
          </h2>
          <p className="mt-2 text-sm text-[#4A5563]">
            Ve vašem prohlížeči je vypnutá hardwarová akcelerace nebo došlo ke ztrátě kontextu WebGL. Obnovte stránku nebo otevřete model v moderním prohlížeči.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="h-full w-full cursor-grab active:cursor-grabbing"
      role="img"
      aria-label="Interaktivní 3D model modulového kontejneru o rozměrech 7000 na 3000 na 2567 milimetrů"
    />
  );
}
