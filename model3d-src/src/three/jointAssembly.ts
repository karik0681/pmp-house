import * as THREE from 'three';
import type { ContainerMaterialLibrary } from './materials';

export interface JointAssemblyHandles {
  group: THREE.Group;
  anchors: Record<string, THREE.Object3D>;
  setState: (modeMix: number, explodeMix: number) => void;
  dispose: () => void;
}

/**
 * Нижний угловой крепёжный узел в переднем правом углу (+L/2, blockH, +W/2),
 * максимально точно повторяющий конструкцию на фотографии IMG_3390:
 * - сплошная угловая стойка и балки основания в одной плоскости (без накладного кронштейна),
 * - единая заподлицо подшивка днища из оцинкованной стали со скосом 45° в углу,
 * - внутренний диагональный оцинкованный элемент усиления и тёмная полость угла,
 * - 2 светлых шестигранных болта с шайбами на внешней вертикальной грани угловой стойки под отверстием,
 * - 2 малых тёмных винта (Torx) на торце продольной балки слева от стыка,
 * - мелкие плоские саморезы вдоль среза 45° и 1 на уголке нижней полки (без крупных болтов снизу).
 * Точные размеры профилей, толщина стали и класс крепежа намеренно не фиксируются (эскиз).
 */
export function buildBottomCornerJoint(
  mats: ContainerMaterialLibrary,
  cornerPos: THREE.Vector3
): JointAssemblyHandles {
  const disposableGeoms: THREE.BufferGeometry[] = [];
  const group = new THREE.Group();
  group.name = 'BottomCornerJoint';
  group.position.copy(cornerPos);

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeoms.push(g);
    return g;
  };

  const addSketchEdges = (
    mesh: THREE.Mesh,
    parent: THREE.Object3D,
    lineMat: THREE.LineBasicMaterial,
    threshold = 28
  ) => {
    const edges = track(new THREE.EdgesGeometry(mesh.geometry, threshold));
    const lines = new THREE.LineSegments(edges, lineMat);
    lines.position.copy(mesh.position);
    lines.rotation.copy(mesh.rotation);
    parent.add(lines);
  };

  const beamH = 0.145;
  const flangeW = 0.080; // width of galvanized bottom return flange (matches containerBuilder underSheet inset 0.08!)
  const wallT = 0.012;
  const segLen = 0.78;
  const colW = 0.138;
  const colH = 0.44;
  const chamfer = 0.36; // 45° diagonal cut on continuous galvanized underside sheet (exact Photo 4!)
  const outerOffset = 0.003; // aligns flush with upper corner column (colW + 0.006 centered at -colW/2)

  // ===========================================================================
  // 1. CONTINUOUS FLUSH DARK ANTHRACITE BOTTOM LONGITUDINAL BEAM (-X from column)
  // ===========================================================================
  const frontBeamGroup = new THREE.Group();
  const fbLen = segLen - colW;
  // Outer vertical web sits flush at z = outerOffset (zero step against corner post!)
  const fbOuter = new THREE.Mesh(
    track(new THREE.BoxGeometry(fbLen, beamH, wallT)),
    mats.frameSteel
  );
  fbOuter.position.set(-colW - fbLen / 2, beamH / 2, outerOffset - wallT / 2);
  fbOuter.castShadow = fbOuter.receiveShadow = true;

  // Pressed horizontal stiffening rib groove along the outer face
  const fbGroove = new THREE.Mesh(
    track(new THREE.BoxGeometry(fbLen - 0.04, 0.018, 0.004)),
    mats.frameDarkTrim
  );
  fbGroove.position.set(-colW - fbLen / 2, beamH * 0.56, outerOffset + 0.001);

  // Flush galvanized bottom return flange (y: [0.002, 0.012] — coplanar with floor sheet!)
  const fbBottom = new THREE.Mesh(
    track(new THREE.BoxGeometry(segLen, 0.010, flangeW + outerOffset)),
    mats.undersideGalv
  );
  fbBottom.position.set(-segLen / 2, 0.007, outerOffset - (flangeW + outerOffset) / 2);
  fbBottom.receiveShadow = true;

  frontBeamGroup.add(fbOuter, fbGroove, fbBottom);
  addSketchEdges(fbOuter, frontBeamGroup, mats.jointSketchLine);
  group.add(frontBeamGroup);

  // ===========================================================================
  // 2. CONTINUOUS FLUSH DARK ANTHRACITE BOTTOM TRANSVERSE END BEAM (-Z from column)
  // ===========================================================================
  const endBeamGroup = new THREE.Group();
  const ebLen = segLen - colW;
  // Outer vertical web sits flush at x = outerOffset
  const ebOuter = new THREE.Mesh(
    track(new THREE.BoxGeometry(wallT, beamH, ebLen)),
    mats.frameSteel
  );
  ebOuter.position.set(outerOffset - wallT / 2, beamH / 2, -colW - ebLen / 2);
  ebOuter.castShadow = ebOuter.receiveShadow = true;

  const ebGroove = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.004, 0.018, ebLen - 0.04)),
    mats.frameDarkTrim
  );
  ebGroove.position.set(outerOffset + 0.001, beamH * 0.56, -colW - ebLen / 2);

  // Flush galvanized bottom return flange (runs cleanly from corner without overlapping z-fighting)
  const ebBottomLen = segLen - flangeW;
  const ebBottom = new THREE.Mesh(
    track(new THREE.BoxGeometry(flangeW + outerOffset, 0.010, ebBottomLen)),
    mats.undersideGalv
  );
  ebBottom.position.set(outerOffset - (flangeW + outerOffset) / 2, 0.007, -flangeW - ebBottomLen / 2);
  ebBottom.receiveShadow = true;

  endBeamGroup.add(ebOuter, ebGroove, ebBottom);
  addSketchEdges(ebOuter, endBeamGroup, mats.jointSketchLine);
  group.add(endBeamGroup);

  // ===========================================================================
  // 3. FLUSH CONTINUOUS CORNER POST WITH ROUND ACCESS HOLE (NO PROUD BRACKET!)
  // ===========================================================================
  const columnGroup = new THREE.Group();
  const postFrontShape = new THREE.Shape();
  postFrontShape.moveTo(-colW, 0);
  postFrontShape.lineTo(outerOffset, 0);
  postFrontShape.lineTo(outerOffset, colH);
  postFrontShape.lineTo(-colW, colH);
  postFrontShape.closePath();

  // Round circular access hole directly above the two vertical hex bolts (Photo 4!)
  const holePath = new THREE.Path();
  holePath.absarc(-colW * 0.48, 0.255, 0.019, 0, Math.PI * 2, false);
  postFrontShape.holes.push(holePath);

  // Extruded inward from z = outerOffset to z = outerOffset - wallT so outer face is 100% flush with fbOuter!
  const postFrontGeo = track(
    new THREE.ExtrudeGeometry(postFrontShape, { depth: wallT, bevelEnabled: false })
  );
  const postFront = new THREE.Mesh(postFrontGeo, mats.frameSteel);
  postFront.position.set(0, 0, outerOffset - wallT);
  postFront.castShadow = postFront.receiveShadow = true;

  // Side-facing flange (+X) sits 100% flush at x = outerOffset with ebOuter!
  const postSide = new THREE.Mesh(
    track(new THREE.BoxGeometry(wallT, colH, colW + outerOffset)),
    mats.frameSteel
  );
  postSide.position.set(outerOffset - wallT / 2, colH / 2, (outerOffset - colW) / 2);
  postSide.castShadow = postSide.receiveShadow = true;

  // Inner dark shadow cavity extending past the round access hole at y = 0.255
  const cavityCore = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.155, 0.36, 0.155)),
    mats.pocketShadow
  );
  cavityCore.position.set(-0.092, 0.19, -0.092);

  // Dedicated dark recess backing directly behind the circular technological hole
  const holeBacking = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16)),
    mats.pocketShadow
  );
  holeBacking.rotation.x = Math.PI / 2;
  holeBacking.position.set(-colW * 0.48, 0.255, outerOffset - wallT - 0.008);

  columnGroup.add(postFront, postSide, cavityCore, holeBacking);
  group.add(columnGroup);

  // ===========================================================================
  // 4. OUTER VERTICAL HEX BOLTS (ONLY ON CORNER POST +Z FACE) + 2 DARK TORX BOLTS
  // ===========================================================================
  const hexBoltsGroup = new THREE.Group();
  const hexHeadGeo = track(new THREE.CylinderGeometry(0.012, 0.012, 0.010, 6));
  const washerGeo = track(new THREE.CylinderGeometry(0.017, 0.017, 0.0035, 16));
  const darkBoltGeo = track(new THREE.CylinderGeometry(0.0075, 0.0075, 0.005, 12));

  const addPostHexBolt = (x: number, y: number) => {
    const w = new THREE.Mesh(washerGeo, mats.brushedChrome);
    w.position.set(x, y, outerOffset + 0.0018);
    w.rotation.x = Math.PI / 2;
    const b = new THREE.Mesh(hexHeadGeo, mats.brushedChrome);
    b.position.set(x, y, outerOffset + 0.0082);
    b.rotation.x = Math.PI / 2;
    b.castShadow = true;
    hexBoltsGroup.add(w, b);
  };

  // Exact vertical pair of bright galvanized hex bolts on corner post outer face (+Z), directly under the round hole!
  addPostHexBolt(-colW * 0.48, 0.052);
  addPostHexBolt(-colW * 0.48, 0.140);

  // 2 small dark flush Torx/button-head bolts on the bottom horizontal beam just left of the corner post seam
  [0.036, 0.112].forEach((by) => {
    const db = new THREE.Mesh(darkBoltGeo, mats.darkBolt);
    db.rotation.x = Math.PI / 2;
    db.position.set(-colW - 0.042, by, outerOffset + 0.002);
    hexBoltsGroup.add(db);
  });
  group.add(hexBoltsGroup);

  // ===========================================================================
  // 5. INTERNAL DIAGONAL GALVANIZED BRACE / REINFORCING CHANNEL (PHOTO 4 SIGNATURE!)
  // ===========================================================================
  const braceGroup = new THREE.Group();
  const braceLen = Math.hypot(chamfer + 0.04, chamfer + 0.04);
  const braceMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(braceLen, 0.072, 0.052)),
    mats.undersideGalv
  );
  braceMesh.rotation.y = Math.PI / 4;
  braceMesh.position.set(-flangeW - chamfer / 2 + 0.015, 0.056, -flangeW - chamfer / 2 + 0.015);
  braceMesh.castShadow = braceMesh.receiveShadow = true;
  braceGroup.add(braceMesh);
  addSketchEdges(braceMesh, braceGroup, mats.jointAccentLine);

  // Recessed inner structural C-flange behind the diagonal brace
  const innerFlange = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.11, 0.082, segLen - 0.24)),
    mats.galvanized
  );
  innerFlange.position.set(-0.175, 0.076, -segLen / 2 - 0.08);
  braceGroup.add(innerFlange);
  group.add(braceGroup);

  // ===========================================================================
  // 6. CONTINUOUS FLUSH GALVANIZED UNDERSIDE SHEET WITH 45° CORNER CUT
  //    Top y = 0.012, thickness 0.010 -> bottom y = 0.002 (coplanar with underSheet & beam flanges!)
  // ===========================================================================
  const sheetGroup = new THREE.Group();
  const sheetShape = new THREE.Shape();
  sheetShape.moveTo(-segLen, -segLen);
  sheetShape.lineTo(-flangeW, -segLen);
  sheetShape.lineTo(-flangeW, -flangeW - chamfer);
  sheetShape.lineTo(-flangeW - chamfer, -flangeW);
  sheetShape.lineTo(-segLen, -flangeW);
  sheetShape.closePath();

  const sheetGeo = track(
    new THREE.ExtrudeGeometry(sheetShape, { depth: 0.010, bevelEnabled: false })
  );
  // Rotate so shape (X, Y) maps to (X, +Z) horizontally and depth extends downward (-Y)
  sheetGeo.rotateX(Math.PI / 2);
  const sheetMesh = new THREE.Mesh(sheetGeo, mats.undersideGalv);
  sheetMesh.position.set(0, 0.012, 0);
  sheetMesh.receiveShadow = true;
  sheetGroup.add(sheetMesh);

  // Highlight ONLY the crisp 45° diagonal cut edge (no rectangle border along the continuous floor seam!)
  const diagEdgeGeo = track(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-flangeW, 0.001, -flangeW - chamfer),
      new THREE.Vector3(-flangeW - chamfer, 0.001, -flangeW),
    ])
  );
  const diagEdgeLine = new THREE.Line(diagEdgeGeo, mats.jointAccentLine);
  sheetGroup.add(diagEdgeLine);
  group.add(sheetGroup);

  // ===========================================================================
  // 7. SMALL LOW-PROFILE FLUSH SELF-TAPPING SCREWS ON UNDERSIDE (EXACT PHOTO 4!)
  //    3–4 tiny screws along the 45° diagonal edge + 1 tiny screw near the corner flange
  // ===========================================================================
  const screwsGroup = new THREE.Group();
  const screwHeadGeo = track(new THREE.CylinderGeometry(0.0068, 0.0052, 0.0024, 12));
  const screwSlotGeo = track(new THREE.BoxGeometry(0.007, 0.0008, 0.0014));
  const screwPositions: Array<[number, number, number]> = [
    // 4 small low-profile screws evenly spaced strictly inside the 45° cut edge (x + z = -0.556)
    [-0.134, 0.001, -0.422],
    [-0.231, 0.001, -0.325],
    [-0.325, 0.001, -0.231],
    [-0.422, 0.001, -0.134],
    // 1 small screw on the galvanized corner return flange (exact Photo 4 right corner!)
    [-0.036, -0.003, -0.056],
  ];

  screwPositions.forEach(([sx, sy, sz]) => {
    const head = new THREE.Mesh(screwHeadGeo, mats.brushedChrome);
    head.position.set(sx, sy, sz);
    const slotA = new THREE.Mesh(screwSlotGeo, mats.darkBolt);
    slotA.position.set(sx, sy - 0.0014, sz);
    const slotB = new THREE.Mesh(screwSlotGeo, mats.darkBolt);
    slotB.rotation.y = Math.PI / 2;
    slotB.position.set(sx, sy - 0.0014, sz);
    screwsGroup.add(head, slotA, slotB);
  });
  group.add(screwsGroup);

  // ===========================================================================
  // 8. CLEAN ANCHORS FOR NON-OVERLAPPING 2D CALLOUT LABELS (0% -> 100%)
  // ===========================================================================
  const makeAnchor = (parent: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };

  const anchors: Record<string, THREE.Object3D> = {
    bottomBeam: makeAnchor(frontBeamGroup, -0.44, 0.085, 0.012),
    cornerPost: makeAnchor(columnGroup, -0.018, 0.34, 0.016),
    hexBolts: makeAnchor(hexBoltsGroup, -colW * 0.48 + 0.018, 0.096, 0.020),
    screws: makeAnchor(screwsGroup, -0.134, 0.001, -0.422),
    diagonalBrace: makeAnchor(braceGroup, -flangeW - chamfer * 0.48, 0.056, -flangeW - chamfer * 0.48),
    bottomSheet: makeAnchor(sheetGroup, -0.54, 0.002, -0.34),
  };

  // Frame, post and bolts are the container's own one-piece parts: no duplicated segments here.
  frontBeamGroup.visible = endBeamGroup.visible = hexBoltsGroup.visible = false;
  postFront.visible = postSide.visible = cavityCore.visible = false;
  holeBacking.position.z = -0.005;

  const setState = (modeMix: number, explodeMix: number) => {
    const m = THREE.MathUtils.clamp(modeMix, 0, 1);
    const e = THREE.MathUtils.clamp(explodeMix, 0, 1);

    // Subtle schematic CAD outlines appear softly in joint inspection mode
    mats.jointSketchLine.opacity = m * 0.42;
    mats.jointAccentLine.opacity = m * 0.82;

    // At 0% explode everything sits 100% flush and assembled as in IMG_3390!
    // Dragging the slider > 0% smoothly separates layers along mechanical assembly axes.
    frontBeamGroup.position.set(-e * 0.08, 0, e * 0.08);
    endBeamGroup.position.set(e * 0.08, 0, -e * 0.08);
    hexBoltsGroup.position.set(e * 0.09, e * 0.05, e * 0.13);
    braceGroup.position.set(-e * 0.04, -e * 0.05, -e * 0.04);
    sheetGroup.position.set(-e * 0.06, -e * 0.11, -e * 0.06);
    screwsGroup.position.set(-e * 0.06, -e * 0.15, -e * 0.06);
  };

  setState(0, 0);

  return {
    group,
    anchors,
    setState,
    dispose: () => {
      disposableGeoms.forEach((g) => g.dispose());
    },
  };
}
