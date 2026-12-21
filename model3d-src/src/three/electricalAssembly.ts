import * as THREE from 'three';
import type { ContainerMaterialLibrary } from './materials';

export interface ElectricalAssemblyHandles {
  group: THREE.Group;
  switchHitMesh: THREE.Mesh;
  electricalAnchor: THREE.Object3D;
  setSwitchOn: (on: boolean) => void;
  setClipPlane: (plane: THREE.Plane | null) => void;
  dispose: () => void;
}

/**
 * Surface-mounted interior electrical installation per official manufacturer spec:
 * - White PVC cable trunking / NYM cable runs along the inner rear wall & left end wall
 * - Junction boxes along the top distribution run
 * - Double power sockets at standard interior height (~0.45 m above floor)
 * - White clickable wall light switch beside the entrance door (front inner wall & rear demo switch)
 * - Note: clipped smoothly together with the container body in cutaway mode.
 */
export function buildElectricalAssembly(mats: ContainerMaterialLibrary): ElectricalAssemblyHandles {
  const disposableGeoms: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeoms.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F2F4F5'),
      roughness: 0.42,
      metalness: 0.04,
    })
  );
  const nymCableMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#D5DCE1'),
      roughness: 0.65,
      metalness: 0.02,
    })
  );
  const socketRecessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#303840'),
      roughness: 0.85,
      metalness: 0.1,
    })
  );
  const switchBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F8FAFB'),
      roughness: 0.34,
      metalness: 0.04,
    })
  );
  const switchRockerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFFFFF'),
      emissive: new THREE.Color('#F5A23A'),
      emissiveIntensity: 0.32,
      roughness: 0.28,
      metalness: 0.02,
    })
  );

  // Subtle dark border indicator around the clickable wall light switch
  const switchIndicatorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C86428'),
      emissive: new THREE.Color('#C86428'),
      emissiveIntensity: 0.45,
      roughness: 0.4,
    })
  );

  const clipMats = [
    trunkMat,
    nymCableMat,
    socketRecessMat,
    switchBodyMat,
    switchRockerMat,
    switchIndicatorMat,
  ];

  const group = new THREE.Group();
  group.name = 'InteriorElectricalSystem';

  // Inner wall surface coordinates (matching containerBuilder.ts)
  // rearWallZ = -1.418, rearInt depth = 0.023 at +0.0295 -> inner face is at z = -1.377!
  // frontWallZ = +1.418, inner face is at z = +1.377!
  // leftWallX = -3.418, inner face is at x = -3.377!
  const rearFaceZ = -1.372;
  const frontFaceZ = 1.372;
  const leftFaceX = -3.372;
  const floorTopY = 0.165;
  const highRunY = 2.26;
  const socketY = floorTopY + 0.38; // ~0.545 m
  const switchY = floorTopY + 1.12; // ~1.285 m

  // 1. Main horizontal white PVC cable trunking along upper rear wall & left end wall
  const rearTopTrunk = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.62, 0.042, 0.024)),
    trunkMat
  );
  rearTopTrunk.position.set(0, highRunY, rearFaceZ + 0.012);
  group.add(rearTopTrunk);

  const leftTopTrunk = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.024, 0.042, 2.74)),
    trunkMat
  );
  leftTopTrunk.position.set(leftFaceX + 0.012, highRunY, 0);
  group.add(leftTopTrunk);

  // Subtle grey NYM feeder cable running cleanly along ceiling corner beside trunking
  const nymRunRear = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.0085, 0.0085, 6.56, 8)),
    nymCableMat
  );
  nymRunRear.rotation.z = Math.PI / 2;
  nymRunRear.position.set(0, highRunY + 0.036, rearFaceZ + 0.012);
  group.add(nymRunRear);

  // Junction boxes along rear top distribution run
  [-2.15, -0.58, 1.15].forEach((jx) => {
    const jb = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.095, 0.095, 0.044)),
      switchBodyMat
    );
    jb.position.set(jx, highRunY, rearFaceZ + 0.022);
    group.add(jb);
  });

  // Helper: surface-mounted double power socket facing +Z (on rear wall)
  const addDoubleSocketRear = (x: number) => {
    // Vertical trunk drop from upper run to socket
    const dropH = highRunY - socketY;
    const drop = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.028, dropH, 0.020)),
      trunkMat
    );
    drop.position.set(x, socketY + dropH / 2, rearFaceZ + 0.010);
    group.add(drop);

    const box = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.165, 0.088, 0.042)),
      switchBodyMat
    );
    box.position.set(x, socketY, rearFaceZ + 0.021);
    group.add(box);

    // Dual circular socket recesses + pin holes
    [-0.042, 0.042].forEach((dx) => {
      const ring = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 16)),
        socketRecessMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x + dx, socketY, rearFaceZ + 0.042);
      group.add(ring);
    });
  };

  addDoubleSocketRear(-2.15);
  addDoubleSocketRear(-0.58);
  addDoubleSocketRear(1.15);

  // Also add one power socket on the visible left end wall (x = leftFaceX, facing +X)
  const leftDropH = highRunY - socketY;
  const leftDrop = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.020, leftDropH, 0.028)),
    trunkMat
  );
  leftDrop.position.set(leftFaceX + 0.010, socketY + leftDropH / 2, 0.45);
  const leftSocketBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.042, 0.088, 0.165)),
    switchBodyMat
  );
  leftSocketBox.position.set(leftFaceX + 0.021, socketY, 0.45);
  group.add(leftDrop, leftSocketBox);
  [-0.042, 0.042].forEach((dz) => {
    const ring = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 16)),
      socketRecessMat
    );
    ring.rotation.z = Math.PI / 2;
    ring.position.set(leftFaceX + 0.042, socketY, 0.45 + dz);
    group.add(ring);
  });

  // 2. Small circuit breaker / distribution box (rozvaděč) on rear left upper wall
  const panelBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.24, 0.30, 0.075)),
    switchBodyMat
  );
  panelBox.position.set(-2.98, 1.72, rearFaceZ + 0.038);
  const panelWindow = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.18, 0.075, 0.012)),
    mats.frameSteel
  );
  panelWindow.position.set(-2.98, 1.76, rearFaceZ + 0.076);
  const panelDrop = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.032, highRunY - 1.87, 0.022)),
    trunkMat
  );
  panelDrop.position.set(-2.98, 1.87 + (highRunY - 1.87) / 2, rearFaceZ + 0.011);
  group.add(panelBox, panelWindow, panelDrop);

  // 3. White wall light switch (vypínač) inside right beside entrance door AND visible on rear wall!
  // Main interactive wall switch mounted clearly on the inner REAR wall at x = -1.18 (100% visible in cutaway!)
  const swX = -1.18;
  const swDrop = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.024, highRunY - switchY, 0.018)),
    trunkMat
  );
  swDrop.position.set(swX, switchY + (highRunY - switchY) / 2, rearFaceZ + 0.009);
  const swBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.105, 0.115, 0.036)),
    switchBodyMat
  );
  swBody.position.set(swX, switchY, rearFaceZ + 0.018);

  const swRocker = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.056, 0.070, 0.018)),
    switchRockerMat
  );
  swRocker.position.set(swX, switchY, rearFaceZ + 0.036);

  const swIndicator = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.026, 0.008, 0.006)),
    switchIndicatorMat
  );
  swIndicator.position.set(swX, switchY + 0.044, rearFaceZ + 0.038);

  // Generous invisible hit box for effortless clicking on the wall switch
  const switchHitMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.28, 0.30, 0.14)),
    trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  switchHitMesh.position.set(swX, switchY, rearFaceZ + 0.055);
  switchHitMesh.name = 'WallLightSwitch';
  group.add(swDrop, swBody, swRocker, swIndicator, switchHitMesh);

  // Secondary authentic switch right beside the entrance door on inner front wall (z = +1.372)
  const doorSwX = -0.62;
  const doorSwDrop = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.024, highRunY - switchY, 0.018)),
    trunkMat
  );
  doorSwDrop.position.set(doorSwX, switchY + (highRunY - switchY) / 2, frontFaceZ - 0.009);
  const doorSwBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.095, 0.105, 0.034)),
    switchBodyMat
  );
  doorSwBody.position.set(doorSwX, switchY, frontFaceZ - 0.018);
  const doorSwRocker = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.052, 0.064, 0.016)),
    switchRockerMat
  );
  doorSwRocker.position.set(doorSwX, switchY, frontFaceZ - 0.034);
  group.add(doorSwDrop, doorSwBody, doorSwRocker);

  // Clean anchor for Czech "Elektroinstalace" callout on the visible rear wall run
  const electricalAnchor = new THREE.Object3D();
  electricalAnchor.position.set(-0.58, socketY + 0.04, rearFaceZ + 0.06);
  group.add(electricalAnchor);

  const setSwitchOn = (on: boolean) => {
    swRocker.rotation.x = on ? -0.14 : 0.14;
    doorSwRocker.rotation.x = on ? 0.14 : -0.14;
    switchRockerMat.emissiveIntensity = on ? 0.36 : 0.0;
    switchIndicatorMat.emissiveIntensity = on ? 0.72 : 0.0;
    switchIndicatorMat.color.set(on ? '#E67A28' : '#7C8690');
  };

  const setClipPlane = (plane: THREE.Plane | null) => {
    const planes = plane ? [plane] : [];
    for (const m of clipMats) {
      m.clippingPlanes = planes;
      m.clipShadows = false;
    }
  };

  setSwitchOn(true);

  return {
    group,
    switchHitMesh,
    electricalAnchor,
    setSwitchOn,
    setClipPlane,
    dispose: () => {
      disposableGeoms.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
