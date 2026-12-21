import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface ContainerMaterialLibrary {
  frameSteel: THREE.MeshStandardMaterial;
  frameDarkTrim: THREE.MeshStandardMaterial;
  signLogo: THREE.MeshBasicMaterial;
  wallPanel: THREE.MeshStandardMaterial;
  intermediatePost: THREE.MeshStandardMaterial;
  roofDeck: THREE.MeshStandardMaterial;
  doorLeaf: THREE.MeshStandardMaterial;
  doorFrameLight: THREE.MeshStandardMaterial;
  pvcWhite: THREE.MeshStandardMaterial;
  galvanized: THREE.MeshStandardMaterial;
  undersideGalv: THREE.MeshStandardMaterial;
  brushedChrome: THREE.MeshStandardMaterial;
  darkBolt: THREE.MeshStandardMaterial;
  rubberGasket: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  pocketShadow: THREE.MeshStandardMaterial;
  supportBlock: THREE.MeshStandardMaterial;
  interiorWall: THREE.MeshStandardMaterial;
  interiorCeiling: THREE.MeshStandardMaterial;
  interiorFloor: THREE.MeshStandardMaterial;
  interiorLed: THREE.MeshStandardMaterial;
  jointSketchLine: THREE.LineBasicMaterial;
  jointAccentLine: THREE.LineBasicMaterial;
  // Dedicated unclipped materials strictly for the Razrez multi-layer cross-section cap
  cutInsulation: THREE.MeshStandardMaterial;
  cutEps: THREE.MeshStandardMaterial;
  cutCementBoard: THREE.MeshStandardMaterial;
  cutOsb: THREE.MeshStandardMaterial;
  cutSteelDark: THREE.MeshStandardMaterial;
  cutGalvFrame: THREE.MeshStandardMaterial;
  cutSteelInner: THREE.MeshStandardMaterial;
  cutOuterSheet: THREE.MeshStandardMaterial;
  cutInnerSheet: THREE.MeshStandardMaterial;
  cutGalvSheet: THREE.MeshStandardMaterial;
  cutFloorFinish: THREE.MeshStandardMaterial;
  cutPvcFloor: THREE.MeshStandardMaterial;
  cutRoofSheet: THREE.MeshStandardMaterial;
  cutEdgeLine: THREE.LineBasicMaterial;
  cutAccentLine: THREE.LineBasicMaterial;
  setClipPlane: (plane: THREE.Plane | null) => void;
  setInteriorLight: (on: boolean) => void;
  dispose: () => void;
}

export function createContainerMaterials(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): ContainerMaterialLibrary {
  const frameSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#262E36'),
    metalness: 0.2,
    roughness: 0.78,
    roughnessMap: textures.steelRoughness,
    normalMap: textures.steelNormal,
    normalScale: new THREE.Vector2(0.07, 0.07),
    envMapIntensity: 0.8,
  });

  const frameDarkTrim = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1D242B'),
    metalness: 0.48,
    roughness: 0.50,
  });

  const signLogo = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false });

  const wallPanel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D4D8D2'),
    map: textures.panelAlbedo,
    normalMap: textures.panelNormal,
    normalScale: new THREE.Vector2(0.96, 0.96),
    roughnessMap: textures.panelRoughness,
    roughness: 0.72,
    metalness: 0.16,
  });

  const intermediatePost = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#AAB2B9'),
    metalness: 0.28,
    roughness: 0.48,
  });

  const roofDeck = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9BA4AC'),
    map: textures.roofAlbedo,
    normalMap: textures.roofNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughness: 0.46,
    metalness: 0.56,
  });

  const doorLeaf = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#B4BBC2'),
    metalness: 0.22,
    roughness: 0.52,
    roughnessMap: textures.steelRoughness,
    normalMap: textures.steelNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
  });

  const doorFrameLight = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#879099'),
    metalness: 0.28,
    roughness: 0.58,
  });

  // Bright crisp white PVC window frame (cleanest highlight against slightly cooler panels)
  const pvcWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F5F7F9'),
    metalness: 0.04,
    roughness: 0.28,
  });

  const galvanized = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#B2BAC0'),
    metalness: 0.78,
    roughness: 0.34,
  });

  // Matte spangled galvanized zinc sheet underside (exact Photo 4 match)
  const undersideGalv = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#CFD5D7'),
    map: textures.galvAlbedo,
    roughnessMap: textures.galvRoughness,
    metalness: 0.38,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });

  const brushedChrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#DCE2E8'),
    metalness: 0.92,
    roughness: 0.20,
  });

  const darkBolt = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1B2025'),
    metalness: 0.62,
    roughness: 0.44,
  });

  const rubberGasket = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#171B1E'),
    metalness: 0.0,
    roughness: 0.92,
  });

  // Crisp reflective architectural double-pane glazing catching sky & RoomEnvironment reflections
  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#344B5E'),
    metalness: 0.28,
    roughness: 0.04,
    transmission: isSoftwareGl ? 0 : 0.18,
    transparent: true,
    opacity: isSoftwareGl ? 0.88 : 0.90,
    ior: 1.55,
    thickness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    reflectivity: 1.0,
    envMapIntensity: 2.8,
    depthWrite: false,
  });

  const pocketShadow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#090C0F'),
    metalness: 0.04,
    roughness: 0.98,
  });

  const supportBlock = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#CFC4AE'),
    map: textures.blockAlbedo,
    metalness: 0.0,
    roughness: 0.94,
  });

  const interiorWall = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F2F1EC'),
    metalness: 0.0,
    roughness: 0.85,
  });

  const interiorCeiling = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F6F6F4'),
    metalness: 0.0,
    roughness: 0.88,
  });

  const interiorFloor = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFFFFF'),
    map: textures.woodAlbedo,
    roughnessMap: textures.woodRoughness,
    roughness: 0.78,
    metalness: 0.0,
  });

  const interiorLed = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F5F2EA'),
    emissive: new THREE.Color('#FFF0D4'),
    emissiveIntensity: 0.85,
    roughness: 0.3,
    metalness: 0.0,
  });

  const jointSketchLine = new THREE.LineBasicMaterial({
    color: new THREE.Color('#1B222A'),
    transparent: true,
    opacity: 0.0,
  });

  const jointAccentLine = new THREE.LineBasicMaterial({
    color: new THREE.Color('#C86428'),
    transparent: true,
    opacity: 0.0,
  });

  // Dedicated unclipped cutaway cross-section materials (color-coded to official specs)
  const cutInsulation = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F3BE3B'),
    map: textures.insulationAlbedo,
    normalMap: textures.insulationNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    metalness: 0.0,
    roughness: 0.96,
  });

  const cutEps = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F7F9FA'),
    map: textures.epsAlbedo,
    normalMap: textures.epsNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    metalness: 0.0,
    roughness: 0.94,
  });

  const cutCementBoard = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#A0A6AC'),
    map: textures.cementAlbedo,
    metalness: 0.02,
    roughness: 0.92,
  });

  const cutOsb = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D1A468'),
    map: textures.osbAlbedo,
    metalness: 0.0,
    roughness: 0.88,
  });

  const cutSteelDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#262E36'),
    metalness: 0.58,
    roughness: 0.42,
  });

  const cutGalvFrame = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#BAC2C8'),
    metalness: 0.78,
    roughness: 0.34,
  });

  const cutSteelInner = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5A646E'),
    metalness: 0.65,
    roughness: 0.36,
  });

  // 0.3 mm RAL 9002 grey-white polymer-coated steel sheet
  const cutOuterSheet = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#DADDD6'),
    metalness: 0.32,
    roughness: 0.44,
  });

  const cutInnerSheet = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E8EAE4'),
    metalness: 0.24,
    roughness: 0.48,
  });

  const cutGalvSheet = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#C7CED1'),
    metalness: 0.78,
    roughness: 0.32,
  });

  const cutFloorFinish = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9F7D56'),
    map: textures.woodAlbedo,
    metalness: 0.02,
    roughness: 0.72,
  });

  // 2 mm wear-resistant commercial PVC flooring edge
  const cutPvcFloor = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5B6F7E'),
    metalness: 0.04,
    roughness: 0.56,
  });

  const cutRoofSheet = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#7F8994'),
    metalness: 0.64,
    roughness: 0.36,
  });

  const cutEdgeLine = new THREE.LineBasicMaterial({
    color: new THREE.Color('#1B222A'),
    transparent: true,
    opacity: 0.68,
  });

  const cutAccentLine = new THREE.LineBasicMaterial({
    color: new THREE.Color('#C86428'),
    transparent: true,
    opacity: 0.88,
  });

  // Materials attached to the main container body shell (clipped strictly in "Разрез" mode)
  const clippableMaterials: THREE.Material[] = [
    signLogo,
    frameSteel,
    frameDarkTrim,
    wallPanel,
    intermediatePost,
    roofDeck,
    doorLeaf,
    doorFrameLight,
    pvcWhite,
    galvanized,
    undersideGalv,
    brushedChrome,
    darkBolt,
    rubberGasket,
    glass,
    interiorWall,
    interiorCeiling,
    interiorFloor,
    interiorLed,
  ];

  // Ensure interior surfaces and structural steel render cleanly when looking into the open section
  [interiorWall, interiorCeiling, interiorFloor, frameSteel].forEach((m) => {
    m.side = THREE.DoubleSide;
  });

  const allMaterials: THREE.Material[] = [
    ...clippableMaterials,
    pocketShadow,
    supportBlock,
    jointSketchLine,
    jointAccentLine,
    cutInsulation,
    cutEps,
    cutCementBoard,
    cutOsb,
    cutSteelDark,
    cutGalvFrame,
    cutSteelInner,
    cutOuterSheet,
    cutInnerSheet,
    cutGalvSheet,
    cutFloorFinish,
    cutPvcFloor,
    cutRoofSheet,
    cutEdgeLine,
    cutAccentLine,
  ];

  const setClipPlane = (plane: THREE.Plane | null) => {
    const planes = plane ? [plane] : [];
    for (const mat of clippableMaterials) {
      mat.clippingPlanes = planes;
      mat.clipShadows = Boolean(plane);
    }
  };

  const setInteriorLight = (on: boolean) => {
    interiorLed.emissiveIntensity = on ? 2.6 : 0.04;
    interiorLed.color.set(on ? '#FFFDF5' : '#8A929A');
  };

  return {
    signLogo,
    frameSteel,
    frameDarkTrim,
    wallPanel,
    intermediatePost,
    roofDeck,
    doorLeaf,
    doorFrameLight,
    pvcWhite,
    galvanized,
    undersideGalv,
    brushedChrome,
    darkBolt,
    rubberGasket,
    glass,
    pocketShadow,
    supportBlock,
    interiorWall,
    interiorCeiling,
    interiorFloor,
    interiorLed,
    jointSketchLine,
    jointAccentLine,
    cutInsulation,
    cutEps,
    cutCementBoard,
    cutOsb,
    cutSteelDark,
    cutGalvFrame,
    cutSteelInner,
    cutOuterSheet,
    cutInnerSheet,
    cutGalvSheet,
    cutFloorFinish,
    cutPvcFloor,
    cutRoofSheet,
    cutEdgeLine,
    cutAccentLine,
    setClipPlane,
    setInteriorLight,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
