import * as THREE from 'three';
import { CONTAINER_DIMENSIONS } from '../types/container';
import type { ContainerMaterialLibrary } from './materials';

export interface CutawayAssemblyHandles {
  group: THREE.Group;
  anchors: Record<string, THREE.Object3D>;
  setCutX: (cutX: number) => void;
  setRoofMm: (mm: number) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

/**
 * Multi-layer architectural cross-section ("пирог") cap rendered flush at X = cutX
 * inside the "Разрез" mode, matching official manufacturer specifications:
 * - Wall:  50 mm PU sandwich panel (0.3 mm RAL 9002 steel skins + amber PU foam 42 kg/m³)
 * - Roof:  3-rib capped PU sandwich panel (0.3 mm outer sheet + 3 capped ribs + PU foam + 0.3 mm inner sheet)
 * - Floor: bottom galvanized sheet + cold-formed galvanized U/C-channels (bolt-assembled)
 *          + amber PU foam bays + 14 mm grey cement-bonded board (ЦСП) + 2 mm PVC flooring
 * - Door:  when sliced across doorway -> 1.2 mm steel frame + 0.5 mm steel leaf + white beaded EPS (20 kg/m³)
 * - Window: when sliced across window -> PVC profile + ISICAM double glazing
 */
export function buildCutawayAssembly(mats: ContainerMaterialLibrary): CutawayAssemblyHandles {
  const disposableGeoms: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeoms.push(g);
    return g;
  };

  const W = CONTAINER_DIMENSIONS.width; // 3.000
  const H = CONTAINER_DIMENSIONS.height; // 2.567
  const hW = W / 2; // 1.500

  const bottomBeamH = 0.145;
  const topBeamH = 0.155;
  const beamD = 0.135;
  const wallBottom = bottomBeamH; // 0.145
  const wallTop = H - topBeamH; // 2.412
  const wallH = wallTop - wallBottom; // 2.267
  const wallCenterY = wallBottom + wallH / 2;

  // Front/rear wall Z span matching containerBuilder.ts
  const wallOuterZ = 1.459;
  const wallInnerZ = 1.377;
  const outerSkinT = 0.012; // visual scale for 0.3 mm coated steel skin
  const innerSkinT = 0.012;
  const coreT = wallOuterZ - wallInnerZ - outerSkinT - innerSkinT; // 0.058 (PU 50 mm schematic visual)

  // Door & window X openings (matching containerBuilder.ts)
  const doorHalfW = 0.45;
  const doorTopY = wallBottom + 2.04; // 2.185
  const winCenters = [-2.59, 2.59];
  const winHalfW = 0.49;
  const winBotY = 1.54 - 1.14 / 2; // 0.97
  const winTopY = 1.54 + 1.14 / 2; // 2.11

  const capDepth = 0.022;
  const xFace = 0.003;

  const group = new THREE.Group();
  group.name = 'ArchitecturalCutawayCap';
  group.visible = false;

  const capBody = new THREE.Group();
  capBody.position.x = 0.001; // flush just proud of clipping plane (zero Z-fighting)
  group.add(capBody);

  const addLayerBox = (
    parent: THREE.Object3D,
    h: number,
    zLen: number,
    yCenter: number,
    zCenter: number,
    mat: THREE.Material,
    withEdges = true,
    depth = capDepth
  ) => {
    const geo = track(new THREE.BoxGeometry(depth, h, zLen));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(-depth / 2, yCenter, zCenter);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);

    if (withEdges) {
      const edges = track(new THREE.EdgesGeometry(geo, 25));
      const lines = new THREE.LineSegments(edges, mats.cutEdgeLine);
      lines.position.copy(mesh.position);
      parent.add(lines);
    }
    return mesh;
  };

  // Helper: cold-formed steel U- or C-channel profile facing +X
  const addChannel = (
    parent: THREE.Object3D,
    height: number,
    widthZ: number,
    yBottom: number,
    zCenter: number,
    openInwardSign: number, // +1 opens toward +Z, -1 opens toward -Z
    thickness = 0.013,
    mat: THREE.Material = mats.cutSteelDark,
    withLip = true
  ) => {
    const hw = widthZ / 2;
    const lip = withLip ? Math.min(0.022, height * 0.22) : thickness;
    const shape = new THREE.Shape();
    if (openInwardSign < 0) {
      // Web on +Z outer face, opening toward -Z (interior)
      shape.moveTo(-hw, 0);
      shape.lineTo(hw, 0);
      shape.lineTo(hw, height);
      shape.lineTo(-hw, height);
      shape.lineTo(-hw, height - lip);
      shape.lineTo(-hw + thickness, height - lip);
      shape.lineTo(-hw + thickness, height - thickness);
      shape.lineTo(hw - thickness, height - thickness);
      shape.lineTo(hw - thickness, thickness);
      shape.lineTo(-hw + thickness, thickness);
      shape.lineTo(-hw + thickness, lip);
      shape.lineTo(-hw, lip);
      shape.closePath();
    } else {
      // Web on -Z outer face, opening toward +Z (interior)
      shape.moveTo(-hw, 0);
      shape.lineTo(hw, 0);
      shape.lineTo(hw, lip);
      shape.lineTo(hw - thickness, lip);
      shape.lineTo(hw - thickness, thickness);
      shape.lineTo(-hw + thickness, thickness);
      shape.lineTo(-hw + thickness, height - thickness);
      shape.lineTo(hw - thickness, height - thickness);
      shape.lineTo(hw - thickness, height - lip);
      shape.lineTo(hw, height - lip);
      shape.lineTo(hw, height);
      shape.lineTo(-hw, height);
      shape.closePath();
    }

    const geo = track(new THREE.ExtrudeGeometry(shape, { depth: capDepth, bevelEnabled: false }));
    geo.rotateY(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yBottom, zCenter);
    mesh.receiveShadow = true;
    parent.add(mesh);

    const edges = track(new THREE.EdgesGeometry(geo, 22));
    const lines = new THREE.LineSegments(edges, mats.cutEdgeLine);
    lines.position.copy(mesh.position);
    parent.add(lines);
  };

  // Helper: small chrome bolt head marking weld-free bolted steel joints
  const boltGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 6));
  const addSectionBolt = (parent: THREE.Object3D, y: number, z: number) => {
    const b = new THREE.Mesh(boltGeo, mats.brushedChrome);
    b.rotation.z = Math.PI / 2;
    b.position.set(0.002, y, z);
    parent.add(b);
  };

  // ===========================================================================
  // 1. FLOOR SYSTEM CROSS-SECTION:
  //    galvanized bottom sheet -> galvanized U/C-channels (bolted) + PU bays
  //    -> 14 mm grey cement-bonded board (ЦСП) -> 2 mm PVC flooring (linoleum)
  // ===========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'CutawayFloorLayers';
  capBody.add(floorGroup);

  const floorInnerZ = W - beamD * 2; // 2.730 between perimeter steel beams

  // Layer 1: Bottom galvanized steel sheet (y: 0.000 -> 0.015)
  addLayerBox(floorGroup, 0.015, W - 0.02, 0.0075, 0, mats.cutGalvSheet);

  // Layer 2: Outer perimeter dark anthracite frame channels (photo-accurate!)
  addChannel(floorGroup, bottomBeamH, beamD, 0.0, hW - beamD / 2, -1, 0.015, mats.cutSteelDark, true);
  addChannel(floorGroup, bottomBeamH, beamD, 0.0, -hW + beamD / 2, 1, 0.015, mats.cutSteelDark, true);
  // Subtle chrome bolt heads indicating weld-free bolted frame assembly
  addSectionBolt(floorGroup, 0.045, hW - 0.026);
  addSectionBolt(floorGroup, 0.105, hW - 0.026);
  addSectionBolt(floorGroup, 0.045, -hW + 0.026);
  addSectionBolt(floorGroup, 0.105, -hW + 0.026);

  // Internal galvanized cold-formed U- and C-channel floor chassis joists dividing bays (y: 0.015 -> 0.106)
  const joistZs = [-0.52, 0.52];
  const joistW = 0.062;
  const chH = 0.091;
  const insY = 0.015 + chH / 2;

  const bayBounds: Array<[number, number]> = [
    [-hW + beamD, joistZs[0] - joistW / 2],
    [joistZs[0] + joistW / 2, joistZs[1] - joistW / 2],
    [joistZs[1] + joistW / 2, hW - beamD],
  ];
  // Thermal PU foam fill inside floor chassis bays (amber/yellow)
  bayBounds.forEach(([z0, z1]) => {
    addLayerBox(floorGroup, chH, z1 - z0, insY, (z0 + z1) / 2, mats.cutInsulation);
  });
  // Left joist = galvanized C-channel; right joist = galvanized U-channel (bolted, weld-free!)
  addChannel(floorGroup, chH, joistW, 0.015, joistZs[0], 1, 0.011, mats.cutGalvFrame, true);
  addChannel(floorGroup, chH, joistW, 0.015, joistZs[1], -1, 0.011, mats.cutGalvFrame, false);
  addSectionBolt(floorGroup, 0.060, joistZs[0] - joistW * 0.25);
  addSectionBolt(floorGroup, 0.060, joistZs[1] + joistW * 0.25);

  // Layer 3: 14 mm grey fibrous cement-bonded particle board (ЦСП) (visual thickness 0.036 for clear readability)
  addLayerBox(floorGroup, 0.036, floorInnerZ + 0.02, 0.124, 0, mats.cutCementBoard);

  // Layer 4: 2 mm wear-resistant commercial PVC flooring / linoleum (visual top strip 0.023, flush with intFloor top = 0.165)
  addLayerBox(floorGroup, 0.023, floorInnerZ + 0.01, 0.1535, 0, mats.cutPvcFloor);

  // ===========================================================================
  // 2. ROOF CROSS-SECTION (3-RIB CAPPED PU SANDWICH PANEL, 50 mm, 42 kg/m³):
  //    inner 0.3 mm steel sheet -> yellow/amber PU foam -> 3-rib outer sheet + joint caps
  // ===========================================================================
  const roofGroup = new THREE.Group();
  roofGroup.name = 'CutawayRoofLayers';
  capBody.add(roofGroup);

  // Dark anthracite top perimeter frame beams (matching real photos)
  addChannel(roofGroup, topBeamH, beamD, wallTop, hW - beamD / 2, -1, 0.015, mats.cutSteelDark, true);
  addChannel(roofGroup, topBeamH, beamD, wallTop, -hW + beamD / 2, 1, 0.015, mats.cutSteelDark, true);
  addSectionBolt(roofGroup, wallTop + 0.048, hW - 0.026);
  addSectionBolt(roofGroup, wallTop + 0.112, hW - 0.026);
  addSectionBolt(roofGroup, wallTop + 0.048, -hW + 0.026);
  addSectionBolt(roofGroup, wallTop + 0.112, -hW + 0.026);

  // Layer 1: Inner 0.3 mm polymer-coated steel sheet (y: 2.398 -> 2.420)
  // thickness switch: the ceiling sheet moves down and the foam grows downward from the outer skin
  const roofSheetG = new THREE.Group();
  const roofFoamG = new THREE.Group();
  roofGroup.add(roofSheetG, roofFoamG);
  addLayerBox(roofSheetG, 0.022, floorInnerZ + 0.01, 2.409, 0, mats.cutInnerSheet);

  // Layer 2: Amber/yellow 50 mm PU foam core (42 kg/m³) (y: 2.420 -> 2.498)
  addLayerBox(roofFoamG, 0.078, floorInnerZ + 0.01, 2.459, 0, mats.cutInsulation);

  // Layer 3: EXACT 3-rib profiled outer steel sheet with PU rib cores & capped seam joints!
  const zSpanHalf = floorInnerZ / 2 + 0.01;
  const ribBaseY = 2.498;
  const ribTopY = 2.556;
  const sheetT = 0.011;
  const ribCenters = [-0.84, 0.0, 0.84];
  const ribBaseHalf = 0.095;
  const ribTopHalf = 0.048;

  // Build continuous 3-rib outer steel profile across Z
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-zSpanHalf, ribBaseY);
  ribCenters.forEach((rc) => {
    roofShape.lineTo(rc - ribBaseHalf, ribBaseY);
    roofShape.lineTo(rc - ribTopHalf, ribTopY);
    roofShape.lineTo(rc + ribTopHalf, ribTopY);
    roofShape.lineTo(rc + ribBaseHalf, ribBaseY);
  });
  roofShape.lineTo(zSpanHalf, ribBaseY);
  roofShape.lineTo(zSpanHalf, ribBaseY + sheetT);
  [...ribCenters].reverse().forEach((rc) => {
    roofShape.lineTo(rc + ribBaseHalf, ribBaseY + sheetT);
    roofShape.lineTo(rc + ribTopHalf, ribTopY + sheetT);
    roofShape.lineTo(rc - ribTopHalf, ribTopY + sheetT);
    roofShape.lineTo(rc - ribBaseHalf, ribBaseY + sheetT);
  });
  roofShape.lineTo(-zSpanHalf, ribBaseY + sheetT);
  roofShape.closePath();

  const roofProfGeo = track(
    new THREE.ExtrudeGeometry(roofShape, { depth: capDepth, bevelEnabled: false })
  );
  roofProfGeo.rotateY(-Math.PI / 2);
  const roofProfMesh = new THREE.Mesh(roofProfGeo, mats.cutRoofSheet);
  roofProfMesh.position.set(0, 0, 0);
  roofGroup.add(roofProfMesh);
  const roofProfEdges = track(new THREE.EdgesGeometry(roofProfGeo, 25));
  const roofProfLines = new THREE.LineSegments(roofProfEdges, mats.cutEdgeLine);
  roofProfLines.position.copy(roofProfMesh.position);
  roofGroup.add(roofProfLines);

  // Fill inside each of the 3 trapezoidal ribs with PU foam + dark capped joint strip on top
  ribCenters.forEach((rc) => {
    const ribFoamShape = new THREE.Shape();
    ribFoamShape.moveTo(rc - ribBaseHalf + 0.008, ribBaseY);
    ribFoamShape.lineTo(rc - ribTopHalf + 0.008, ribTopY - 0.002);
    ribFoamShape.lineTo(rc + ribTopHalf - 0.008, ribTopY - 0.002);
    ribFoamShape.lineTo(rc + ribBaseHalf - 0.008, ribBaseY);
    ribFoamShape.closePath();
    const ribFoamGeo = track(
      new THREE.ExtrudeGeometry(ribFoamShape, { depth: capDepth, bevelEnabled: false })
    );
    ribFoamGeo.rotateY(-Math.PI / 2);
    const ribFoam = new THREE.Mesh(ribFoamGeo, mats.cutInsulation);
    roofGroup.add(ribFoam);

    // Joint cap flashing atop each of the 3 roof ribs
    addLayerBox(
      roofGroup,
      0.011,
      ribTopHalf * 2 + 0.032,
      ribTopY + sheetT + 0.006,
      rc,
      mats.cutSteelDark,
      true,
      capDepth + 0.004
    );
  });

  // ===========================================================================
  // 3. WALL 50 mm PU SANDWICH PANEL (0.3 mm RAL 9002 skins + amber PU foam)
  // ===========================================================================
  const buildWallSandwichSegment = (
    parent: THREE.Object3D,
    y0: number,
    y1: number,
    zSign: 1 | -1
  ) => {
    const segH = y1 - y0;
    const segCy = (y0 + y1) / 2;
    const zOuter = zSign * (wallOuterZ - outerSkinT / 2);
    const zCore = zSign * (wallInnerZ + innerSkinT + coreT / 2);
    const zInner = zSign * (wallInnerZ + innerSkinT / 2);
    // 0.3 mm RAL 9002 outer micro-ribbed steel sheet
    addLayerBox(parent, segH, outerSkinT, segCy, zOuter, mats.cutOuterSheet);
    // 50 mm amber/yellow PU foam core (42 kg/m³)
    addLayerBox(parent, segH, coreT, segCy, zCore, mats.cutInsulation);
    // 0.3 mm RAL 9002 inner steel sheet
    addLayerBox(parent, segH, innerSkinT, segCy, zInner, mats.cutInnerSheet);
  };

  // Rear wall is solid across full height
  const rearWallCap = new THREE.Group();
  rearWallCap.name = 'CutawayRearWall';
  buildWallSandwichSegment(rearWallCap, wallBottom, wallTop, -1);
  capBody.add(rearWallCap);

  // Front wall dynamically adapts between:
  // (a) solid 50 mm PU sandwich panel,
  // (b) entrance door cross-section (1.2 mm steel frame + 0.5 mm painted steel leaf + WHITE BEADED EPS 20 kg/m³),
  // (c) PVC window cross-section (PVC profile + double glazing ISICAM).
  const frontSolidCap = new THREE.Group();
  buildWallSandwichSegment(frontSolidCap, wallBottom, wallTop, 1);

  const frontDoorCap = new THREE.Group();
  buildWallSandwichSegment(frontDoorCap, doorTopY, wallTop, 1);
  // 1.2 mm steel door frame header & threshold profiles
  addLayerBox(frontDoorCap, 0.032, 0.098, doorTopY - 0.016, 1.428, mats.cutSteelDark);
  addLayerBox(frontDoorCap, 0.020, 0.112, wallBottom + 0.010, 1.428, mats.cutGalvFrame);
  // Door leaf: 0.5 mm painted steel faces + WHITE BEADED EPS insulation core (20 kg/m³)!
  const doorLeafBot = wallBottom + 0.024;
  const doorLeafTop = doorTopY - 0.034;
  const doorLeafH = doorLeafTop - doorLeafBot;
  const doorLeafCy = (doorLeafBot + doorLeafTop) / 2;
  addLayerBox(frontDoorCap, doorLeafH, 0.010, doorLeafCy, 1.454, mats.cutOuterSheet);
  addLayerBox(frontDoorCap, doorLeafH, 0.036, doorLeafCy, 1.431, mats.cutEps);
  addLayerBox(frontDoorCap, doorLeafH, 0.010, doorLeafCy, 1.408, mats.cutInnerSheet);

  const frontWindowCap = new THREE.Group();
  buildWallSandwichSegment(frontWindowCap, wallBottom, winBotY, 1);
  buildWallSandwichSegment(frontWindowCap, winTopY, wallTop, 1);
  // White PVC multi-chamber sill & head profiles
  addLayerBox(frontWindowCap, 0.068, 0.104, winBotY + 0.034, 1.428, mats.pvcWhite);
  addLayerBox(frontWindowCap, 0.068, 0.104, winTopY - 0.034, 1.428, mats.pvcWhite);
  // Double glazing (ISICAM) spacer + two crisp glass panes
  addLayerBox(frontWindowCap, 0.016, 0.034, winBotY + 0.076, 1.428, mats.cutGalvFrame);
  addLayerBox(frontWindowCap, 0.016, 0.034, winTopY - 0.076, 1.428, mats.cutGalvFrame);
  addLayerBox(
    frontWindowCap,
    winTopY - winBotY - 0.168,
    0.010,
    (winBotY + winTopY) / 2,
    1.415,
    mats.glass,
    false
  );
  addLayerBox(
    frontWindowCap,
    winTopY - winBotY - 0.168,
    0.010,
    (winBotY + winTopY) / 2,
    1.441,
    mats.glass,
    false
  );

  capBody.add(frontSolidCap, frontDoorCap, frontWindowCap);

  // Subtle architectural cut border outline
  const outlinePts = [
    new THREE.Vector3(0.004, 0, -hW),
    new THREE.Vector3(0.004, 0, hW),
    new THREE.Vector3(0.004, H, hW),
    new THREE.Vector3(0.004, H, -hW),
    new THREE.Vector3(0.004, 0, -hW),
  ];
  const outlineGeo = track(new THREE.BufferGeometry().setFromPoints(outlinePts));
  const outlineLoop = new THREE.Line(outlineGeo, mats.cutAccentLine);
  capBody.add(outlineLoop);

  // ===========================================================================
  // 4. ANCHORS FOR NON-OVERLAPPING CALLOUT LABELS
  // ===========================================================================
  const makeAnchor = (x: number, y: number, z: number): THREE.Object3D => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    capBody.add(o);
    return o;
  };

  // Front wall (+Z) projects toward screen LEFT; rear wall (-Z) projects toward screen RIGHT
  const anchors: Record<string, THREE.Object3D> = {
    wallPanel: makeAnchor(xFace, wallCenterY + 0.18, wallOuterZ - outerSkinT - coreT * 0.5),
    floorSub: makeAnchor(xFace, 0.132, 0.72),
    floorFrame: makeAnchor(xFace, 0.058, 0.52),
    roofPanel: makeAnchor(xFace, 2.525, -0.02),
    insulation: makeAnchor(xFace, wallCenterY + 0.08, -(wallInnerZ + innerSkinT + coreT * 0.5)),
    floorFinish: makeAnchor(xFace, 0.155, -0.52),
  };

  const setCutX = (cutX: number) => {
    group.position.x = cutX;
    const inDoor = Math.abs(cutX) < doorHalfW;
    const inWindow = winCenters.some((wc) => Math.abs(cutX - wc) < winHalfW);

    frontSolidCap.visible = !inDoor && !inWindow;
    frontDoorCap.visible = inDoor;
    frontWindowCap.visible = !inDoor && inWindow;

    // Position anchors directly onto the visible material cross-sections
    if (inDoor) {
      anchors.wallPanel.position.set(xFace, (doorTopY + wallTop) / 2, wallOuterZ - outerSkinT - coreT * 0.5);
      anchors.floorFinish.position.set(xFace, wallBottom + 0.96, 1.431); // points directly to white beaded EPS core in door!
    } else if (inWindow) {
      anchors.wallPanel.position.set(xFace, (wallBottom + winBotY) / 2 + 0.10, wallOuterZ - outerSkinT - coreT * 0.5);
      anchors.floorFinish.position.set(xFace, (winBotY + winTopY) / 2, 1.428); // points directly to ISICAM window glass!
    } else {
      anchors.wallPanel.position.set(xFace, wallCenterY + 0.18, wallOuterZ - outerSkinT - coreT * 0.5);
      anchors.floorFinish.position.set(xFace, 0.155, -0.52);
    }
  };

  const setRoofMm = (mm: number) => {
    const k = mm / 50;
    roofFoamG.scale.y = k;
    roofFoamG.position.y = 2.498 * (1 - k);
    roofSheetG.position.y = -0.078 * (k - 1);
  };

  const setVisible = (visible: boolean) => {
    group.visible = visible;
  };

  setCutX(1.12);

  return {
    group,
    anchors,
    setCutX,
    setRoofMm,
    setVisible,
    dispose: () => {
      disposableGeoms.forEach((g) => g.dispose());
    },
  };
}
