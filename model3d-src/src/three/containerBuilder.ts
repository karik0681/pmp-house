import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CONTAINER_DIMENSIONS } from '../types/container';
import { buildCutawayAssembly, type CutawayAssemblyHandles } from './cutawayAssembly';
import { buildElectricalAssembly, type ElectricalAssemblyHandles } from './electricalAssembly';
import { buildBottomCornerJoint, type JointAssemblyHandles } from './jointAssembly';
import type { ContainerMaterialLibrary } from './materials';

export interface BuiltContainer {
  root: THREE.Group;
  doorPivot: THREE.Group;
  dimensionsGroup: THREE.Group;
  blocksGroup: THREE.Group;
  joint: JointAssemblyHandles;
  cutaway: CutawayAssemblyHandles;
  electrical: ElectricalAssemblyHandles;
  dimensionAnchors: Record<'length' | 'width' | 'height', THREE.Object3D>;
  jointHotspotAnchor: THREE.Object3D;
  interiorPointLight: THREE.PointLight;
  interiorPointLightRear: THREE.PointLight;
  setCutawayVisible: (visible: boolean) => void;
  setWidthSide: (sign: 1 | -1) => void;
  dispose: () => void;
}

interface RectHole {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export function buildModularContainer(
  mats: ContainerMaterialLibrary,
  isSoftwareGl: boolean
): BuiltContainer {
  const disposableGeoms: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeoms.push(g);
    return g;
  };

  const L = CONTAINER_DIMENSIONS.length; // 7.000
  const W = CONTAINER_DIMENSIONS.width; // 3.000
  const H = CONTAINER_DIMENSIONS.height; // 2.567
  const blockH = CONTAINER_DIMENSIONS.blockHeight; // 0.220
  const hL = L / 2; // 3.500
  const hW = W / 2; // 1.500

  // Exact structural band heights matching Photos 1–4
  const bottomBeamH = 0.145;
  const topBeamH = 0.155;
  const colW = 0.138;
  const panelThick = 0.082;
  const clearL = L - colW * 2; // 6.724
  const clearW = W - colW * 2; // 2.724
  const wallBottom = bottomBeamH;
  const wallTop = H - topBeamH;
  const wallH = wallTop - wallBottom; // 2.267
  const wallCenterY = wallBottom + wallH / 2;

  // Reserved cutout at bottom-front-right corner (+hL, 0, +hW) for BottomCornerJoint (Photo 4!)
  const jCutX = 0.78;
  const jCutZ = 0.78;
  const jCutY = 0.44;

  const root = new THREE.Group();
  root.name = 'ModularContainerOriginal';

  // Container body group lifted onto concrete support blocks (y = blockH)
  const body = new THREE.Group();
  body.name = 'ContainerBody';
  body.position.y = blockH;
  root.add(body);

  // ===========================================================================
  // 0. CONCRETE SUPPORT BLOCKS (EXACT MATCH TO PHOTOS 1–3, FLUSH ON Y = 0)
  // ===========================================================================
  const blocksGroup = new THREE.Group();
  blocksGroup.name = 'SupportBlocks';
  root.add(blocksGroup);

  const blockGeo = track(new THREE.BoxGeometry(0.46, blockH, 0.22));
  const blockEndGeo = track(new THREE.BoxGeometry(0.22, blockH, 0.46));
  const blockShadowMat = new THREE.MeshBasicMaterial({
    color: '#101418',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const blockShadowGeo = track(new THREE.PlaneGeometry(0.58, 0.34));
  const blockEndShadowGeo = track(new THREE.PlaneGeometry(0.34, 0.58));
  const addBlock = (x: number, z: number, endOrientation = false, name?: string) => {
    const m = new THREE.Mesh(endOrientation ? blockEndGeo : blockGeo, mats.supportBlock);
    m.position.set(x, blockH / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    if (name) m.name = name;
    blocksGroup.add(m);

    const ao = new THREE.Mesh(
      endOrientation ? blockEndShadowGeo : blockShadowGeo,
      blockShadowMat
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.set(x, 0.008, z);
    if (name) ao.name = `${name}Shadow`;
    blocksGroup.add(ao);
  };

  // Front & rear support blocks (5 per long edge — under corners, intermediate posts, center)
  [-3.22, -1.80, 0.0, 1.80].forEach((bx) => {
    addBlock(bx, hW - 0.14);
    addBlock(bx, -hW + 0.14);
  });
  // Right rear corner block
  addBlock(3.22, -hW + 0.14);
  // Right front corner block (hidden smoothly in joint inspection mode so underside pocket is unobstructed!)
  addBlock(3.22, hW - 0.14, false, 'JointCornerBlock');
  // Center end blocks matching Photo 3
  addBlock(-hL + 0.14, 0.0, true);
  addBlock(hL - 0.14, 0.0, true);

  // Helper: perforated wall extrusion with strictly interior holes
  const createPerforatedWall = (
    width: number,
    height: number,
    depth: number,
    holes: RectHole[],
    mat: THREE.Material
  ): THREE.Mesh => {
    const hw = width / 2;
    const hh = height / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();

    for (const h of holes) {
      const p = new THREE.Path();
      p.moveTo(h.x0, h.y0);
      p.lineTo(h.x1, h.y0);
      p.lineTo(h.x1, h.y1);
      p.lineTo(h.x0, h.y1);
      p.closePath();
      shape.holes.push(p);
    }

    const geo = track(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }));
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.9, uv.getY(i) * 0.9);
    }
    uv.needsUpdate = true;
    geo.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Helper: bright white PVC double-casement window matching Photos 1 & 2
  const createWhitePvcWindow = (w: number, h: number): THREE.Group => {
    const wg = new THREE.Group();
    const outerFrameW = 0.068;
    const sashFrameW = 0.044;
    const depth = 0.102;
    const innerW = w - outerFrameW * 2;
    const innerH = h - outerFrameW * 2;

    // Slight proud outer white PVC border casing
    const top = new THREE.Mesh(track(new THREE.BoxGeometry(w, outerFrameW, depth)), mats.pvcWhite);
    top.position.set(0, h / 2 - outerFrameW / 2, 0.012);
    const bot = new THREE.Mesh(track(new THREE.BoxGeometry(w, outerFrameW, depth)), mats.pvcWhite);
    bot.position.set(0, -h / 2 + outerFrameW / 2, 0.012);
    const left = new THREE.Mesh(
      track(new THREE.BoxGeometry(outerFrameW, innerH, depth)),
      mats.pvcWhite
    );
    left.position.set(-w / 2 + outerFrameW / 2, 0, 0.012);
    const right = left.clone();
    right.position.set(w / 2 - outerFrameW / 2, 0, 0.012);

    // Subtle proud exterior flat trim flange
    const trimD = 0.016;
    const tTop = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.04, 0.056, trimD)), mats.pvcWhite);
    tTop.position.set(0, h / 2 - 0.02, 0.058);
    const tBot = tTop.clone();
    tBot.position.set(0, -h / 2 + 0.02, 0.058);
    const tLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.056, h + 0.04, trimD)), mats.pvcWhite);
    tLeft.position.set(-w / 2 + 0.02, 0, 0.058);
    const tRight = tLeft.clone();
    tRight.position.set(w / 2 - 0.02, 0, 0.058);

    // Asymmetric vertical mullion (left sash slightly narrower, matching Photos 1 & 2!)
    const mullionX = -0.025;
    const mullion = new THREE.Mesh(
      track(new THREE.BoxGeometry(sashFrameW, innerH, depth * 0.88)),
      mats.pvcWhite
    );
    mullion.position.set(mullionX, 0, 0.006);

    // Inner sash frame on the left operable pane
    const leftPaneW = mullionX - sashFrameW / 2 - (-w / 2 + outerFrameW);
    const leftPaneCx = -w / 2 + outerFrameW + leftPaneW / 2;
    const lsThick = 0.032;
    const lsTop = new THREE.Mesh(
      track(new THREE.BoxGeometry(leftPaneW, lsThick, depth * 0.72)),
      mats.pvcWhite
    );
    lsTop.position.set(leftPaneCx, innerH / 2 - lsThick / 2, 0.002);
    const lsBot = lsTop.clone();
    lsBot.position.set(leftPaneCx, -innerH / 2 + lsThick / 2, 0.002);
    const lsLeft = new THREE.Mesh(
      track(new THREE.BoxGeometry(lsThick, innerH - lsThick * 2, depth * 0.72)),
      mats.pvcWhite
    );
    lsLeft.position.set(leftPaneCx - leftPaneW / 2 + lsThick / 2, 0, 0.002);
    const lsRight = lsLeft.clone();
    lsRight.position.set(leftPaneCx + leftPaneW / 2 - lsThick / 2, 0, 0.002);

    // Subtle dark rubber glazing seal around panes
    const gasket = new THREE.Mesh(
      track(new THREE.BoxGeometry(innerW - 0.008, innerH - 0.008, 0.042)),
      mats.rubberGasket
    );
    gasket.position.set(0, 0, -0.015);

    // White interior handle visible faintly behind glass (Photo 2!)
    const handle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.016, 0.095, 0.025)),
      mats.pvcWhite
    );
    handle.position.set(mullionX - 0.036, -0.04, -0.038);

    // Dark reflective double-pane glazing
    const pane = new THREE.Mesh(track(new THREE.PlaneGeometry(innerW, innerH)), mats.glass);
    pane.position.set(0, 0, -0.002);
    pane.renderOrder = 2;

    [top, bot, left, right, tTop, tBot, tLeft, tRight, mullion, lsTop, lsBot, lsLeft, lsRight].forEach(
      (m) => {
        m.castShadow = true;
        m.receiveShadow = true;
        wg.add(m);
      }
    );
    wg.add(gasket, handle, pane);
    return wg;
  };

  // Helper: dark-anthracite curved lifting lug (подъёмная проушина) sticking up above the top beam!
  const createLiftingLug = (): THREE.Group => {
    const lg = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-0.048, 0);
    shape.lineTo(0.048, 0);
    shape.lineTo(0.042, 0.056);
    shape.absarc(0, 0.056, 0.042, 0, Math.PI, false);
    shape.lineTo(-0.048, 0);
    shape.closePath();

    const hole = new THREE.Path();
    hole.absarc(0, 0.058, 0.018, 0, Math.PI * 2, false);
    shape.holes.push(hole);

    const geo = track(
      new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 })
    );
    geo.translate(0, 0, -0.008);
    const mesh = new THREE.Mesh(geo, mats.frameSteel);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    lg.add(mesh);
    return lg;
  };

  // Helper: bright silver hex bolt
  const hexBoltGeo = track(new THREE.CylinderGeometry(0.0115, 0.0115, 0.012, 6));
  const washerGeo = track(new THREE.CylinderGeometry(0.0175, 0.0185, 0.003, 32));
  const smallScrewGeo = track(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 8));
  const placeBolt = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    rotX: number,
    rotZ: number,
    dark = false
  ) => {
    const b = new THREE.Mesh(dark ? smallScrewGeo : hexBoltGeo, dark ? mats.darkBolt : mats.brushedChrome);
    b.position.set(x, y, z);
    b.rotation.set(rotX, 0, rotZ);
    parent.add(b);
    if (!dark) {
      b.castShadow = true;
      const washer = new THREE.Mesh(washerGeo, mats.brushedChrome);
      washer.position.y = Math.sign(rotX ? z : -x) * -0.0015;
      b.add(washer);
    }
  };

  // Helper: horizontal beam with pressed stiffening groove
  const addGroovedBeam = (
    parent: THREE.Object3D,
    len: number,
    h: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    alongX: boolean
  ) => {
    const geo = alongX
      ? track(new RoundedBoxGeometry(len, h, depth, 3, 0.007))
      : track(new RoundedBoxGeometry(depth, h, len, 3, 0.007));
    const beam = new THREE.Mesh(geo, mats.frameSteel);
    beam.position.set(x, y, z);
    beam.castShadow = true;
    beam.receiveShadow = true;
    parent.add(beam);

    // Subtle pressed horizontal stiffening groove line on exterior face (Photos 2–4)
    const gOut = alongX ? Math.sign(z) * (depth / 2 + 0.001) : Math.sign(x) * (depth / 2 + 0.001);
    const gGeo = alongX
      ? track(new THREE.BoxGeometry(len - (y < 1 ? 0.3 : 0.08), 0.018, 0.004))
      : track(new THREE.BoxGeometry(0.004, 0.018, len - (y < 1 ? 0.3 : 0.08)));
    const groove = new THREE.Mesh(gGeo, mats.frameDarkTrim);
    groove.position.set(
      alongX ? x : x + gOut,
      y + (y < 1 ? 0.01 : -0.01),
      alongX ? z + gOut : z
    );
    parent.add(groove);
  };

  // ===========================================================================
  // 1. DARK ANTHRACITE PERIMETER STEEL FRAME (NO ISO CASTINGS, NO FORK POCKETS!)
  // ===========================================================================
  const frameGroup = new THREE.Group();
  frameGroup.name = 'PerimeterFrame';
  body.add(frameGroup);

  // Two mutually exclusive corner states:
  // - solidCornerGroup: seamless continuous walls/frame/column for hero, front, side, roof views
  // - cutawayCornerGroup: notched walls + BottomCornerJoint exclusively for "Узел крепления"
  const solidCornerGroup = new THREE.Group();
  solidCornerGroup.name = 'SolidCornerMode';
  const cutawayCornerGroup = new THREE.Group();
  cutawayCornerGroup.name = 'CutawayCornerMode';
  cutawayCornerGroup.visible = false;
  body.add(solidCornerGroup);

  const beamD = 0.135;
  const botY = bottomBeamH / 2;
  const topY = H - topBeamH / 2;

  // Bottom longitudinal beams (front beam shortened at +X corner for BottomCornerJoint!)
  addGroovedBeam(frameGroup, L, bottomBeamH, beamD, 0, botY, hW - beamD / 2, true);
  // Rear full bottom beam
  addGroovedBeam(frameGroup, L, bottomBeamH, beamD, 0, botY, -hW + beamD / 2, true);
  // Left full bottom end beam
  addGroovedBeam(frameGroup, W, bottomBeamH, beamD, -hL + beamD / 2, botY, 0, false);
  // Right bottom end beam (shortened at +Z corner for BottomCornerJoint!)
  addGroovedBeam(frameGroup, W, bottomBeamH, beamD, hL - beamD / 2, botY, 0, false);

  // Top full perimeter beams
  addGroovedBeam(frameGroup, L, topBeamH, beamD, 0, topY, hW - beamD / 2, true);
  addGroovedBeam(frameGroup, L, topBeamH, beamD, 0, topY, -hW + beamD / 2, true);
  addGroovedBeam(frameGroup, W, topBeamH, beamD, -hL + beamD / 2, topY, 0, false);
  addGroovedBeam(frameGroup, W, topBeamH, beamD, hL - beamD / 2, topY, 0, false);

  // Subtle dark mounting screws along top & bottom end beams (exact Photo 3 rhythm!)
  [-1.08, -0.54, 0.0, 0.54, 1.08].forEach((sz) => {
    [-hL - 0.002, hL + 0.002].forEach((sx) => {
      const sign = Math.sign(sx);
      placeBolt(frameGroup, sx, H - topBeamH + 0.022, sz, 0, Math.PI / 2, true);
      placeBolt(frameGroup, sx, bottomBeamH - 0.022, sz, 0, Math.PI / 2, true);
      // Slight outer offset ignored for tiny screw depth
      void sign;
    });
  });

  // 3 Full vertical corner columns + 1 shortened front-right corner column (above BottomCornerJoint)
  const addCornerColumn = (cx: number, cz: number, yStart: number, yEnd: number) => {
    const ch = yEnd - yStart;
    const col = new THREE.Mesh(
      track(new RoundedBoxGeometry(colW + 0.006, ch, colW + 0.006, 3, 0.007)),
      mats.frameSteel
    );
    col.position.set(cx, yStart + ch / 2, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    frameGroup.add(col);

    const sx = Math.sign(cx);
    const sz = Math.sign(cz);
    // Top corner bright hex bolts (Photos 2 & 3!)
    placeBolt(frameGroup, cx - sx * 0.015, H - 0.042, cz + sz * (colW / 2 + 0.006), Math.PI / 2, 0);
    placeBolt(frameGroup, cx - sx * 0.015, H - 0.112, cz + sz * (colW / 2 + 0.006), Math.PI / 2, 0);
    placeBolt(frameGroup, cx + sx * (colW / 2 + 0.006), H - 0.042, cz - sz * 0.015, 0, Math.PI / 2);
    placeBolt(frameGroup, cx + sx * (colW / 2 + 0.006), H - 0.112, cz - sz * 0.015, 0, Math.PI / 2);

    // Bottom corner bolts (skip front-right corner because BottomCornerJoint provides them!)
    if (!(sx > 0 && sz > 0)) {
      placeBolt(frameGroup, cx - sx * 0.015, 0.048, cz + sz * (colW / 2 + 0.006), Math.PI / 2, 0);
      placeBolt(frameGroup, cx - sx * 0.015, 0.115, cz + sz * (colW / 2 + 0.006), Math.PI / 2, 0);
      placeBolt(frameGroup, cx + sx * (colW / 2 + 0.006), 0.048, cz - sz * 0.015, 0, Math.PI / 2);
      placeBolt(frameGroup, cx + sx * (colW / 2 + 0.006), 0.115, cz - sz * 0.015, 0, Math.PI / 2);
    }
  };

  // Round access hole above the bottom bolts on both outer faces of the corner posts (not on the middle posts)
  const holeGeo = track(new THREE.CircleGeometry(0.021, 48));
  const holeRimGeo = track(new THREE.TorusGeometry(0.0212, 0.0011, 10, 48));
  const addAccessHole = (x: number, z: number, rotY: number) => {
    const hole = new THREE.Mesh(holeGeo, mats.rubberGasket);
    const rim = new THREE.Mesh(holeRimGeo, mats.frameSteel);
    [hole, rim].forEach((m) => {
      m.position.set(x, 0.215, z);
      m.rotation.y = rotY;
      frameGroup.add(m);
    });
  };
  [1, -1].forEach((sx) =>
    [1, -1].forEach((sz) => {
      addAccessHole(sx * (hL - 0.052), sz * (hW + 0.0036), sz > 0 ? 0 : Math.PI);
      addAccessHole(sx * (hL + 0.0036), sz * (hW - 0.052), (sx * Math.PI) / 2);
    })
  );

  // Galvanised underside of the perimeter beams
  const flangeShape = new THREE.Shape();
  flangeShape.moveTo(-hL, -hW).lineTo(hL, -hW).lineTo(hL, hW).lineTo(-hL, hW).closePath();
  const flangeHole = new THREE.Path();
  const fi = beamD + 0.001;
  flangeHole.moveTo(-hL + fi, -hW + fi).lineTo(-hL + fi, hW - fi).lineTo(hL - fi, hW - fi).lineTo(hL - fi, -hW + fi).closePath();
  flangeShape.holes.push(flangeHole);
  const flangeGeo = track(new THREE.ExtrudeGeometry(flangeShape, { depth: 0.003, bevelEnabled: false }));
  flangeGeo.rotateX(Math.PI / 2);
  const flange = new THREE.Mesh(flangeGeo, mats.undersideGalv);
  flange.receiveShadow = true;
  frameGroup.add(flange);

  addCornerColumn(-hL + colW / 2, -hW + colW / 2, 0, H);
  addCornerColumn(hL - colW / 2, -hW + colW / 2, 0, H);
  addCornerColumn(-hL + colW / 2, hW - colW / 2, 0, H);
  addCornerColumn(hL - colW / 2, hW - colW / 2, 0, H);

  // Bottom-right corner bright hex bolts in solid overview mode (exact match to Photos 1–3!)
  placeBolt(solidCornerGroup, hL - colW / 2 - 0.015, 0.048, hW + 0.006, Math.PI / 2, 0);
  placeBolt(solidCornerGroup, hL - colW / 2 - 0.015, 0.115, hW + 0.006, Math.PI / 2, 0);
  placeBolt(solidCornerGroup, hL + 0.006, 0.048, hW - colW / 2 - 0.015, 0, Math.PI / 2);
  placeBolt(solidCornerGroup, hL + 0.006, 0.115, hW - colW / 2 - 0.015, 0, Math.PI / 2);

  // ===========================================================================
  // 2. INTERMEDIATE LIGHT-GREY VERTICAL POSTS + DARK LIFTING LUGS (PHOTO 1 & 2!)
  // ===========================================================================
  const postXs = [-1.80, 1.80];
  postXs.forEach((px) => {
    [1, -1].forEach((side) => {
      const post = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.145, wallH + 0.12, 0.068)),
        mats.intermediatePost
      );
      post.position.set(px, wallCenterY - 0.01, side * (hW - 0.018));
      post.castShadow = true;
      post.receiveShadow = true;
      frameGroup.add(post);

      // Top dark anthracite flange plate connecting post to top beam + 2×2 hex bolt cluster (Photo 1!)
      const zBolt = side * (hW + 0.018);
      const topCap = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.148, 0.155, 0.016)),
        mats.frameSteel
      );
      topCap.position.set(px, topY, side * (hW + 0.006));
      frameGroup.add(topCap);

      [-0.042, 0.042].forEach((bx) => {
        placeBolt(frameGroup, px + bx, H - 0.048, zBolt, Math.PI / 2, 0);
        placeBolt(frameGroup, px + bx, H - 0.112, zBolt, Math.PI / 2, 0);
      });

      // Bottom hex bolts (Photo 1!)
      [-0.036, 0.036].forEach((bx) => {
        placeBolt(frameGroup, px + bx, 0.072, zBolt, Math.PI / 2, 0);
      });

      // Iconic curved dark-anthracite lifting lug sticking UP above top beam (Photo 1 & 2!)
      const lug = createLiftingLug();
      lug.position.set(px, H - 0.008, side * (hW - 0.042));
      frameGroup.add(lug);
    });
  });

  // ===========================================================================
  // 3. ROOF DECK & TRANSVERSE TIE BEAMS
  // ===========================================================================
  const roofGroup = new THREE.Group();
  roofGroup.name = 'RoofAssembly';
  body.add(roofGroup);

  const roofSlab = new THREE.Mesh(
    track(new THREE.BoxGeometry(L - 0.24, 0.055, W - 0.24)),
    mats.roofDeck
  );
  roofSlab.position.set(0, H - 0.09, 0);
  roofSlab.castShadow = true;
  roofSlab.receiveShadow = true;
  roofGroup.add(roofSlab);

  // Subtle physical ribs across roof
  const ribCount = 24;
  const ribGeo = track(new THREE.BoxGeometry(0.052, 0.022, W - 0.30));
  const ribInst = new THREE.InstancedMesh(ribGeo, mats.roofDeck, ribCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const rx = -3.16 + (i / (ribCount - 1)) * 6.32;
    dummy.position.set(rx, H - 0.055, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ribInst.setMatrixAt(i, dummy.matrix);
  }
  ribInst.instanceMatrix.needsUpdate = true;
  ribInst.computeBoundingSphere();
  roofGroup.add(ribInst);

  // Transverse roof cross-beams aligned with the intermediate lifting-lug posts!
  postXs.forEach((tx) => {
    const tie = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.042, W - 0.14)),
      mats.frameSteel
    );
    tie.position.set(tx, H - 0.026, 0);
    tie.castShadow = true;
    roofGroup.add(tie);
  });

  // ===========================================================================
  // 4. WALL SANDWICH PANELS (EXACT MATCH TO PHOTOS 1, 2, 3)
  // ===========================================================================
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'SandwichWalls';
  body.add(wallsGroup);

  const frontWallZ = hW - 0.082;
  const rearWallZ = -hW + 0.082;
  const leftWallX = -hL + 0.082;
  const rightWallX = hL - 0.082;

  // Front wall openings: 2 symmetric white PVC windows + flush center light-grey door!
  const wLeftX = -2.59;
  const wRightX = 2.59;
  const winW = 1.06;
  const winH = 1.14;
  const winCenterYWorld = 1.54;
  const winCenterYLocal = winCenterYWorld - wallCenterY;

  const doorCenterX = 0.0;
  const doorW = 0.96;
  const doorH = 2.04;
  const doorBottomYLocal = -wallH / 2;

  // Notched outer contour for front wall (doorway at bottom + tiny notch at bottom-right joint!)
  const createNotchedFrontWall = (depth: number, mat: THREE.Material): THREE.Mesh => {
    const hw = clearL / 2;
    const hh = wallH / 2;
    const d0 = doorCenterX - doorW / 2;
    const d1 = doorCenterX + doorW / 2;
    const dTop = doorBottomYLocal + doorH;
    const jx = hL - jCutX;
    const jy = jCutY - wallCenterY;

    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(d0, -hh);
    shape.lineTo(d0, dTop);
    shape.lineTo(d1, dTop);
    shape.lineTo(d1, -hh);
    shape.lineTo(jx, -hh);
    shape.lineTo(jx, jy);
    shape.lineTo(hw, jy);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();

    // Strictly interior window holes
    [wLeftX, wRightX].forEach((wx) => {
      const p = new THREE.Path();
      p.moveTo(wx - winW / 2, winCenterYLocal - winH / 2);
      p.lineTo(wx + winW / 2, winCenterYLocal - winH / 2);
      p.lineTo(wx + winW / 2, winCenterYLocal + winH / 2);
      p.lineTo(wx - winW / 2, winCenterYLocal + winH / 2);
      p.closePath();
      shape.holes.push(p);
    });

    const geo = track(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }));
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.9, uv.getY(i) * 0.9);
    }
    uv.needsUpdate = true;
    geo.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Notched front wall for cutaway joint mode only
  const frontCutExt = createNotchedFrontWall(panelThick * 0.72, mats.wallPanel);
  frontCutExt.position.set(0, wallCenterY, frontWallZ + panelThick * 0.14);
  const frontCutInt = createNotchedFrontWall(panelThick * 0.28, mats.interiorWall);
  frontCutInt.position.set(0, wallCenterY, frontWallZ - panelThick * 0.36);
  cutawayCornerGroup.add(frontCutExt, frontCutInt);

  // Seamless solid front wall for main views (NO bottom-right cutout!)
  const createSolidFrontWall = (depth: number, mat: THREE.Material): THREE.Mesh => {
    const hw = clearL / 2;
    const hh = wallH / 2;
    const d0 = doorCenterX - doorW / 2;
    const d1 = doorCenterX + doorW / 2;
    const dTop = doorBottomYLocal + doorH;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(d0, -hh);
    shape.lineTo(d0, dTop);
    shape.lineTo(d1, dTop);
    shape.lineTo(d1, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();
    [wLeftX, wRightX].forEach((wx) => {
      const p = new THREE.Path();
      p.moveTo(wx - winW / 2, winCenterYLocal - winH / 2);
      p.lineTo(wx + winW / 2, winCenterYLocal - winH / 2);
      p.lineTo(wx + winW / 2, winCenterYLocal + winH / 2);
      p.lineTo(wx - winW / 2, winCenterYLocal + winH / 2);
      p.closePath();
      shape.holes.push(p);
    });
    const geo = track(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }));
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.9, uv.getY(i) * 0.9);
    }
    uv.needsUpdate = true;
    geo.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  const frontSolidExt = createSolidFrontWall(panelThick * 0.72, mats.wallPanel);
  frontSolidExt.position.set(0, wallCenterY, frontWallZ + panelThick * 0.14);
  const frontSolidInt = createSolidFrontWall(panelThick * 0.28, mats.interiorWall);
  frontSolidInt.position.set(0, wallCenterY, frontWallZ - panelThick * 0.36);
  solidCornerGroup.add(frontSolidExt, frontSolidInt);

  // Subtle vertical sandwich panel seam lines across front bay (Photo 1!)
  const seamGeo = track(new THREE.BoxGeometry(0.008, wallH - 0.01, 0.006));
  [-0.96, 0.96].forEach((sx) => {
    const seam = new THREE.Mesh(seamGeo, mats.doorFrameLight);
    seam.position.set(sx, wallCenterY, frontWallZ + panelThick * 0.51);
    wallsGroup.add(seam);
  });

  // Two bright white PVC double-casement windows
  const fwLeft = createWhitePvcWindow(winW, winH);
  fwLeft.position.set(wLeftX, winCenterYWorld, frontWallZ);
  const fwRight = createWhitePvcWindow(winW, winH);
  fwRight.position.set(wRightX, winCenterYWorld, frontWallZ);
  // Mirror right window slightly so operable sash sits cleanly symmetrical
  fwRight.scale.x = -1;
  wallsGroup.add(fwLeft, fwRight);

  // Rear long wall (solid micro-ribbed sandwich panels, honest mirror symmetry)
  const rearExt = createPerforatedWall(clearL, wallH, panelThick * 0.72, [], mats.wallPanel);
  rearExt.position.set(0, wallCenterY, rearWallZ - panelThick * 0.14);
  const rearInt = createPerforatedWall(clearL, wallH, panelThick * 0.28, [], mats.interiorWall);
  rearInt.position.set(0, wallCenterY, rearWallZ + panelThick * 0.36);
  wallsGroup.add(rearExt, rearInt);

  [-2.6, -1.73, -0.86, 0.0, 0.86, 1.73, 2.6].forEach((sx) => {
    const seam = new THREE.Mesh(seamGeo, mats.doorFrameLight);
    seam.position.set(sx, wallCenterY, rearWallZ - panelThick * 0.51);
    wallsGroup.add(seam);
  });

  // Left end wall (-X): EXACT Photo 2 & 3 — completely solid, 3 equal vertical panel bays!
  const leftExt = createPerforatedWall(clearW, wallH, panelThick * 0.72, [], mats.wallPanel);
  leftExt.rotation.y = -Math.PI / 2;
  leftExt.position.set(leftWallX - panelThick * 0.14, wallCenterY, 0);
  const leftInt = createPerforatedWall(clearW, wallH, panelThick * 0.28, [], mats.interiorWall);
  leftInt.rotation.y = -Math.PI / 2;
  leftInt.position.set(leftWallX + panelThick * 0.36, wallCenterY, 0);
  wallsGroup.add(leftExt, leftInt);

  const endSeamGeo = track(new THREE.BoxGeometry(0.006, wallH - 0.01, 0.008));
  [-clearW / 6, clearW / 6].forEach((sz) => {
    const s = new THREE.Mesh(endSeamGeo, mats.doorFrameLight);
    s.position.set(leftWallX - panelThick * 0.51, wallCenterY, sz);
    wallsGroup.add(s);
  });

  // Right end wall (+X): solid 3 panels + notch at bottom-right corner for BottomCornerJoint!
  const createNotchedRightWall = (depth: number, mat: THREE.Material): THREE.Mesh => {
    const hw = clearW / 2;
    const hh = wallH / 2;
    const jz = hW - jCutZ;
    const jy = jCutY - wallCenterY;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(jz, -hh);
    shape.lineTo(jz, jy);
    shape.lineTo(hw, jy);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();

    const geo = track(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }));
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.9, uv.getY(i) * 0.9);
    }
    uv.needsUpdate = true;
    geo.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  const rightCutExt = createNotchedRightWall(panelThick * 0.72, mats.wallPanel);
  rightCutExt.rotation.y = -Math.PI / 2;
  rightCutExt.position.set(rightWallX + panelThick * 0.14, wallCenterY, 0);
  const rightCutInt = createNotchedRightWall(panelThick * 0.28, mats.interiorWall);
  rightCutInt.rotation.y = -Math.PI / 2;
  rightCutInt.position.set(rightWallX - panelThick * 0.36, wallCenterY, 0);
  cutawayCornerGroup.add(rightCutExt, rightCutInt);

  // Seamless solid right end wall for main views
  const rightSolidExt = createPerforatedWall(clearW, wallH, panelThick * 0.72, [], mats.wallPanel);
  rightSolidExt.rotation.y = -Math.PI / 2;
  rightSolidExt.position.set(rightWallX + panelThick * 0.14, wallCenterY, 0);
  const rightSolidInt = createPerforatedWall(clearW, wallH, panelThick * 0.28, [], mats.interiorWall);
  rightSolidInt.rotation.y = -Math.PI / 2;
  rightSolidInt.position.set(rightWallX - panelThick * 0.36, wallCenterY, 0);
  solidCornerGroup.add(rightSolidExt, rightSolidInt);

  [-clearW / 6, clearW / 6].forEach((sz) => {
    const s = new THREE.Mesh(endSeamGeo, mats.doorFrameLight);
    s.position.set(rightWallX + panelThick * 0.51, wallCenterY, sz);
    wallsGroup.add(s);
  });

  // ===========================================================================
  // 5. FLUSH SOLID LIGHT-GREY ENTRANCE DOOR (EXACT PHOTO 1 & 2 MATCH!)
  // ===========================================================================
  // Company sign above the door: anthracite plate in the frame colour with the white logo
  const signW = 0.8;
  const signH = 0.178;
  const signY = wallBottom + doorH + (wallTop - wallBottom - doorH) / 2;
  const signZ = hW + 0.004;
  const signPlate = new THREE.Mesh(track(new RoundedBoxGeometry(signW, signH, 0.05, 3, 0.006)), mats.frameSteel);
  signPlate.position.set(doorCenterX, signY, signZ - 0.018);
  signPlate.castShadow = true;
  const signLogo = new THREE.Mesh(track(new THREE.PlaneGeometry(0.64, 0.64 * (96 / 424))), mats.signLogo);
  signLogo.position.set(doorCenterX, signY, signZ + 0.0085);
  body.add(signPlate, signLogo);

  const doorFrameGroup = new THREE.Group();
  doorFrameGroup.position.set(doorCenterX, wallBottom, frontWallZ + 0.01);
  body.add(doorFrameGroup);

  const dFrameT = 0.028;
  const dFrameD = 0.095;
  const dLeftJamb = new THREE.Mesh(
    track(new THREE.BoxGeometry(dFrameT, doorH, dFrameD)),
    mats.doorFrameLight
  );
  dLeftJamb.position.set(-doorW / 2 + dFrameT / 2, doorH / 2, 0.0);
  const dRightJamb = dLeftJamb.clone();
  dRightJamb.position.set(doorW / 2 - dFrameT / 2, doorH / 2, 0.0);
  const dHeader = new THREE.Mesh(
    track(new THREE.BoxGeometry(doorW, dFrameT, dFrameD)),
    mats.doorFrameLight
  );
  dHeader.position.set(0, doorH - dFrameT / 2, 0.0);
  const dThreshold = new THREE.Mesh(
    track(new THREE.BoxGeometry(doorW, 0.016, 0.11)),
    mats.galvanized
  );
  dThreshold.position.set(0, 0.008, 0.01);
  doorFrameGroup.add(dLeftJamb, dRightJamb, dHeader, dThreshold);

  // Door leaf pivot at LEFT edge (hinges on left, handle on right, swings outward!)
  const leafW = doorW - dFrameT * 2;
  const leafH = doorH - dFrameT - 0.018;
  const doorPivot = new THREE.Group();
  doorPivot.name = 'EntranceDoorPivot';
  doorPivot.position.set(-leafW / 2, 0.016, 0.02);
  doorFrameGroup.add(doorPivot);

  const leafMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(leafW, leafH, 0.048)),
    mats.doorLeaf
  );
  leafMesh.position.set(leafW / 2, leafH / 2, 0);
  leafMesh.castShadow = true;
  leafMesh.receiveShadow = true;
  doorPivot.add(leafMesh);

  // 3 slim white/silver barrel hinges on the LEFT side (Photo 1!)
  [0.24, 1.02, 1.76].forEach((hy) => {
    const hinge = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.010, 0.010, 0.095, 12)),
      mats.pvcWhite
    );
    hinge.position.set(0.0, hy, 0.026);
    doorPivot.add(hinge);
  });

  // Stainless vertical narrow escutcheon + lever handle pointing LEFT on RIGHT side (Photo 1!)
  const addHandle = (zSide: number) => {
    const plate = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.032, 0.21, 0.008)),
      mats.brushedChrome
    );
    plate.position.set(leafW - 0.068, 0.99, zSide * 0.028);
    const stem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.009, 0.009, 0.036, 12)),
      mats.brushedChrome
    );
    stem.rotation.x = Math.PI / 2;
    stem.position.set(leafW - 0.068, 1.03, zSide * 0.046);
    const lever = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.115, 0.016, 0.014)),
      mats.brushedChrome
    );
    lever.position.set(leafW - 0.118, 1.03, zSide * 0.065);
    const keyhole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 10)),
      mats.darkBolt
    );
    keyhole.rotation.x = Math.PI / 2;
    keyhole.position.set(leafW - 0.068, 0.945, zSide * 0.034);
    doorPivot.add(plate, stem, lever, keyhole);
  };
  addHandle(1);
  addHandle(-1);

  // ===========================================================================
  // 6. UNDERSIDE GALVANIZED STEEL FLOOR SHEET (NOTCHED AT +X, +Z FOR PHOTO 4!)
  // ===========================================================================
  const underShape = new THREE.Shape();
  underShape.moveTo(-hL + 0.08, -hW + 0.08);
  underShape.lineTo(hL - 0.08, -hW + 0.08);
  underShape.lineTo(hL - 0.08, hW - jCutZ);
  underShape.lineTo(hL - jCutX, hW - jCutZ);
  underShape.lineTo(hL - jCutX, hW - 0.08);
  underShape.lineTo(-hL + 0.08, hW - 0.08);
  underShape.closePath();

  const underGeo = track(
    new THREE.ExtrudeGeometry(underShape, { depth: 0.010, bevelEnabled: false })
  );
  underGeo.rotateX(Math.PI / 2);
  const underSheet = new THREE.Mesh(underGeo, mats.undersideGalv);
  underSheet.position.set(0, 0.012, 0);
  underSheet.receiveShadow = true;
  body.add(underSheet);

  // Solid underside corner infill patch for main views (zero hole visible when orbiting low!)
  const underPatch = new THREE.Mesh(
    track(new THREE.BoxGeometry(jCutX - 0.08, 0.012, jCutZ - 0.08)),
    mats.undersideGalv
  );
  underPatch.position.set(hL - 0.08 - (jCutX - 0.08) / 2, 0.008, hW - 0.08 - (jCutZ - 0.08) / 2);
  solidCornerGroup.add(underPatch);

  // Transverse under-floor galvanized support ribs (visible subtly from low angles)
  const crossCount = 5;
  const crossGeo = track(new THREE.BoxGeometry(0.085, 0.09, W - 0.28));
  const crossInst = new THREE.InstancedMesh(crossGeo, mats.undersideGalv, crossCount);
  for (let i = 0; i < crossCount; i++) {
    const x = -2.4 + (i / (crossCount - 1)) * 4.8;
    dummy.position.set(x, 0.068, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    crossInst.setMatrixAt(i, dummy.matrix);
  }
  crossInst.instanceMatrix.needsUpdate = true;
  crossInst.computeBoundingSphere();
  body.add(crossInst);

  // ===========================================================================
  // 7. INTERIOR ROOM (OAK FLOOR, WHITE CEILING, LINEAR LEDS)
  // ===========================================================================
  const intFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(clearL - 0.04, 0.02, clearW - 0.04)),
    mats.interiorFloor
  );
  intFloor.position.set(0, bottomBeamH + 0.01, 0);
  intFloor.receiveShadow = true;
  body.add(intFloor);

  const intCeiling = new THREE.Mesh(
    track(new THREE.BoxGeometry(clearL - 0.04, 0.02, clearW - 0.04)),
    mats.interiorCeiling
  );
  intCeiling.position.set(0, wallTop - 0.01, 0);
  body.add(intCeiling);

  const ledGeo = track(new THREE.BoxGeometry(1.45, 0.012, 0.24));
  [-1.65, 1.65].forEach((lx) => {
    const ledFrame = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.50, 0.014, 0.28)),
      mats.frameSteel
    );
    ledFrame.position.set(lx, wallTop - 0.022, 0);
    const led = new THREE.Mesh(ledGeo, mats.interiorLed);
    led.position.set(lx, wallTop - 0.026, 0);
    body.add(ledFrame, led);
  });

  const interiorPointLight = new THREE.PointLight('#FFDFA8', 5.2, 9.5, 1.4);
  interiorPointLight.position.set(-1.55, wallTop - 0.24, 0);
  const interiorPointLightRear = new THREE.PointLight('#FFDFA8', 4.6, 8.5, 1.4);
  interiorPointLightRear.position.set(1.25, wallTop - 0.24, 0);
  if (!isSoftwareGl) {
    interiorPointLight.castShadow = false;
    interiorPointLightRear.castShadow = false;
  }
  body.add(interiorPointLight, interiorPointLightRear);

  // Surface-mounted interior electrical installation (cable trunking, NYM, sockets, switch)
  const electrical = buildElectricalAssembly(mats);
  body.add(electrical.group);

  // ===========================================================================
  // 8. BOTTOM-FRONT-RIGHT CORNER JOINT (ONLY SHOWN IN Detail spoje MODE!)
  // ===========================================================================
  const joint = buildBottomCornerJoint(mats, new THREE.Vector3(hL, 0, hW));
  body.add(joint.group);
  joint.group.visible = false;

  // Architectural cross-section cap (ONLY SHOWN IN Řez MODE!)
  const cutaway = buildCutawayAssembly(mats);
  body.add(cutaway.group);

  // Hotspot button right at the bottom-front-right corner (matches Photo 4!)
  const jointHotspotAnchor = new THREE.Object3D();
  jointHotspotAnchor.position.set(hL + 0.02, blockH + 0.14, hW + 0.08);
  root.add(jointHotspotAnchor);

  // ===========================================================================
  // 9. ARCHITECTURAL 3D DIMENSION LINES (7 000 × 3 000 × 2 567 мм)
  // ===========================================================================
  const dimensionsGroup = new THREE.Group();
  dimensionsGroup.name = 'DimensionLines';
  const dimMat = new THREE.LineBasicMaterial({ color: '#3E4852', transparent: true, opacity: 0.72 });

  const makeLine = (points: THREE.Vector3[]) =>
    new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(points)), dimMat);

  // Length: 7000 mm along front floor
  const lz = hW + 0.56;
  dimensionsGroup.add(
    makeLine([new THREE.Vector3(-hL, 0.015, lz), new THREE.Vector3(hL, 0.015, lz)]),
    makeLine([new THREE.Vector3(-hL, 0.015, hW + 0.14), new THREE.Vector3(-hL, 0.015, lz + 0.14)]),
    makeLine([new THREE.Vector3(hL, 0.015, hW + 0.14), new THREE.Vector3(hL, 0.015, lz + 0.14)])
  );

  // Width: 3000 mm along right floor
  const wx = hL + 0.56;
  const widthGroup = new THREE.Group(); // mirrored to the end wall that faces the camera
  dimensionsGroup.add(widthGroup);
  widthGroup.add(
    makeLine([new THREE.Vector3(wx, 0.015, -hW), new THREE.Vector3(wx, 0.015, hW)]),
    makeLine([new THREE.Vector3(hL + 0.14, 0.015, -hW), new THREE.Vector3(wx + 0.14, 0.015, -hW)]),
    makeLine([new THREE.Vector3(hL + 0.14, 0.015, hW), new THREE.Vector3(wx + 0.14, 0.015, hW)])
  );

  // Height: 2567 mm measured strictly on the container frame (blockH -> blockH + H)
  const hx = -hL - 0.44;
  dimensionsGroup.add(
    makeLine([new THREE.Vector3(hx, blockH, hW), new THREE.Vector3(hx, blockH + H, hW)]),
    makeLine([new THREE.Vector3(-hL - 0.10, blockH, hW), new THREE.Vector3(hx - 0.12, blockH, hW)]),
    makeLine([new THREE.Vector3(-hL - 0.10, blockH + H, hW), new THREE.Vector3(hx - 0.12, blockH + H, hW)])
  );

  const makeAnchor = (x: number, y: number, z: number): THREE.Object3D => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    dimensionsGroup.add(o);
    return o;
  };
  const dimensionAnchors = {
    length: makeAnchor(0, 0.08, lz),
    width: makeAnchor(wx, 0.08, 0),
    height: makeAnchor(hx - 0.04, blockH + H / 2, hW),
  };
  widthGroup.add(dimensionAnchors.width);
  const setWidthSide = (sign: 1 | -1) => widthGroup.scale.setX(sign);
  root.add(dimensionsGroup);

  const setCutawayVisible = (visible: boolean) => {
    // walls and frame stay one piece; the joint view only opens the underside corner
    underPatch.visible = !visible;
    joint.group.visible = visible;
  };

  return {
    root,
    doorPivot,
    dimensionsGroup,
    blocksGroup,
    joint,
    cutaway,
    electrical,
    dimensionAnchors,
    jointHotspotAnchor,
    interiorPointLight,
    interiorPointLightRear,
    setCutawayVisible,
    setWidthSide,
    dispose: () => {
      disposableGeoms.forEach((g) => g.dispose());
      blockShadowMat.dispose();
      dimMat.dispose();
      joint.dispose();
      cutaway.dispose();
      electrical.dispose();
    },
  };
}
