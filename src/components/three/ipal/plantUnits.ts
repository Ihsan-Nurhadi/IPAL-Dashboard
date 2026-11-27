import * as THREE from 'three';
import { IpalUnitId } from '../../../types/ipal';

export interface PlantUnitsHandle {
  group: THREE.Group;
  unitGroups: Record<Exclude<IpalUnitId, 'all'>, THREE.Group>;
  pickList: THREE.Object3D[];
  updateAnimations: (t: number, dt: number, animate: boolean) => void;
  setTheme: (isDark: boolean) => void;
}

/**
 * Membuat bentuk oval/racetrack (stadium) untuk Bak Aerasi Oxidation Ditch
 * sesuai foto aerial kompleks IPAL.
 */
function createRacetrackWallGeometry(
  straightLen: number,
  outerRadius: number,
  wallThick: number,
  height: number
): THREE.ExtrudeGeometry {
  const half = straightLen / 2;
  const outer = new THREE.Shape();
  outer.moveTo(-half, -outerRadius);
  outer.lineTo(half, -outerRadius);
  outer.absarc(half, 0, outerRadius, -Math.PI / 2, Math.PI / 2, false);
  outer.lineTo(-half, outerRadius);
  outer.absarc(-half, 0, outerRadius, Math.PI / 2, (Math.PI * 3) / 2, false);

  const innerR = outerRadius - wallThick;
  const hole = new THREE.Path();
  hole.moveTo(-half, -innerR);
  hole.lineTo(-half, innerR);
  hole.absarc(-half, 0, innerR, Math.PI / 2, (Math.PI * 3) / 2, true);
  hole.absarc(half, 0, innerR, -Math.PI / 2, Math.PI / 2, true);
  // Build clean CCW hole
  const cleanHole = new THREE.Path();
  cleanHole.moveTo(-half, innerR);
  cleanHole.lineTo(half, innerR);
  cleanHole.absarc(half, 0, innerR, Math.PI / 2, -Math.PI / 2, true);
  cleanHole.lineTo(-half, -innerR);
  cleanHole.absarc(-half, 0, innerR, -Math.PI / 2, Math.PI / 2, true);
  outer.holes.push(cleanHole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 24,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createRacetrackWaterGeometry(straightLen: number, radius: number): THREE.ShapeGeometry {
  const half = straightLen / 2;
  const s = new THREE.Shape();
  s.moveTo(-half, -radius);
  s.lineTo(half, -radius);
  s.absarc(half, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-half, radius);
  s.absarc(-half, 0, radius, Math.PI / 2, (Math.PI * 3) / 2, false);
  const geo = new THREE.ShapeGeometry(s, 24);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function createIpalPlantUnits(disposables: Array<{ dispose: () => void }>): PlantUnitsHandle {
  const group = new THREE.Group();

  const reg = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const M = (color: string, roughness = 0.82) =>
    reg(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 }));

  const mTankBlue = M('#b8d4e0', 0.85);
  const mTankConcrete = M('#c6cdd0', 0.9);
  const mSteel = M('#7c878e', 0.72);
  const mSteelDark = M('#455057', 0.78);
  const mWallWhite = M('#dce2e4', 0.88);
  const mRoofTerra = M('#b56649', 0.86);
  const mPipeRaw = M('#6e5c4f', 0.82);
  const mPipeChem = M('#c4983a', 0.8);
  const mPipeClean = M('#4d839e', 0.78);
  const mPipeSludge = M('#383d42', 0.85);
  const mSolarCell = M('#22364f', 0.65);

  const mWaterInlet = reg(
    new THREE.MeshStandardMaterial({ color: '#58444a', roughness: 0.45, metalness: 0 })
  );
  const mWaterAeration = reg(
    new THREE.MeshStandardMaterial({ color: '#7a6349', roughness: 0.48, metalness: 0 })
  );
  const mWaterClarifier = reg(
    new THREE.MeshStandardMaterial({ color: '#395a5f', roughness: 0.34, metalness: 0 })
  );
  const mWaterOutlet = reg(
    new THREE.MeshStandardMaterial({ color: '#4d7f91', roughness: 0.3, metalness: 0 })
  );

  const addMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number
  ) => {
    reg(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. INLET & BAR SCREEN (Kiri Bawah dekat gerbang masuk)
  // =========================================================================
  const inletG = new THREE.Group();
  group.add(inletG);
  addMesh(inletG, new THREE.BoxGeometry(2.6, 0.95, 2.2), mTankConcrete, -11.5, 0.475, 11.2);
  // Rim walls around basin
  addMesh(inletG, new THREE.BoxGeometry(2.6, 0.22, 0.18), mTankConcrete, -11.5, 1.06, 12.21);
  addMesh(inletG, new THREE.BoxGeometry(2.6, 0.22, 0.18), mTankConcrete, -11.5, 1.06, 10.19);
  addMesh(inletG, new THREE.BoxGeometry(0.18, 0.22, 1.84), mTankConcrete, -12.71, 1.06, 11.2);
  addMesh(inletG, new THREE.BoxGeometry(0.18, 0.22, 1.84), mTankConcrete, -10.29, 1.06, 11.2);
  addMesh(inletG, new THREE.BoxGeometry(2.22, 0.08, 1.82), mWaterInlet, -11.5, 0.99, 11.2);
  // Bar screen rack
  for (let i = -3; i <= 3; i++) {
    const bar = addMesh(
      inletG,
      new THREE.BoxGeometry(0.04, 0.9, 0.04),
      mSteelDark,
      -11.5 + i * 0.25,
      1.15,
      10.6
    );
    bar.rotation.x = 0.35;
  }
  addMesh(inletG, new THREE.CylinderGeometry(0.24, 0.24, 0.7, 14), mSteelDark, -10.8, 1.25, 11.5);

  // =========================================================================
  // 2. TANGKI EKUALISASI UTAMA (Silinder tertutup besar, Kanan Atas)
  // =========================================================================
  const eqG = new THREE.Group();
  group.add(eqG);
  addMesh(eqG, new THREE.CylinderGeometry(3.5, 3.5, 3.6, 32), mTankBlue, 3.2, 1.8, -9.8);
  addMesh(eqG, new THREE.CylinderGeometry(3.62, 3.62, 0.16, 32), mTankConcrete, 3.2, 3.62, -9.8);
  addMesh(eqG, new THREE.BoxGeometry(1.4, 0.45, 1.4), mSteel, 3.2, 3.85, -9.8);
  // Top perimeter safety handrail ring
  const eqRail = addMesh(
    eqG,
    new THREE.TorusGeometry(3.48, 0.035, 6, 32),
    mSteelDark,
    3.2,
    4.32,
    -9.8
  );
  eqRail.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addMesh(
      eqG,
      new THREE.CylinderGeometry(0.03, 0.03, 0.65, 6),
      mSteelDark,
      3.2 + Math.cos(a) * 3.48,
      4.0,
      -9.8 + Math.sin(a) * 3.48
    );
  }
  // Access ladder & safety cage top
  addMesh(eqG, new THREE.BoxGeometry(0.5, 3.7, 0.14), mSteelDark, 0.1, 1.85, -8.0);

  // =========================================================================
  // 3. UNIT KOAGULASI & KIMIA (Kanan Tengah)
  // =========================================================================
  const chemG = new THREE.Group();
  group.add(chemG);
  // Chemical dosing tank (putih/terang)
  addMesh(chemG, new THREE.CylinderGeometry(0.85, 0.85, 2.3, 20), mWallWhite, 11.5, 1.15, 2.5);
  addMesh(chemG, new THREE.CylinderGeometry(0.9, 0.9, 0.12, 20), mSteel, 11.5, 2.32, 2.5);
  // Rapid mixing & flocculation pit (open top basin)
  addMesh(chemG, new THREE.BoxGeometry(2.4, 1.02, 1.6), mTankConcrete, 9.2, 0.51, 3.2);
  addMesh(chemG, new THREE.BoxGeometry(2.4, 0.22, 0.16), mTankConcrete, 9.2, 1.13, 3.92);
  addMesh(chemG, new THREE.BoxGeometry(2.4, 0.22, 0.16), mTankConcrete, 9.2, 1.13, 2.48);
  addMesh(chemG, new THREE.BoxGeometry(0.16, 0.22, 1.28), mTankConcrete, 8.08, 1.13, 3.2);
  addMesh(chemG, new THREE.BoxGeometry(0.16, 0.22, 1.28), mTankConcrete, 10.32, 1.13, 3.2);
  addMesh(chemG, new THREE.BoxGeometry(2.06, 0.08, 1.26), mWaterInlet, 9.2, 1.06, 3.2);
  // Mixer motor
  addMesh(chemG, new THREE.CylinderGeometry(0.18, 0.18, 0.5, 12), mSteelDark, 9.2, 1.45, 3.2);

  // =========================================================================
  // 4. BAK AERASI / OXIDATION DITCH 1 & 2 (2 Bak Oval Racetrack)
  // =========================================================================
  const buildOxidationDitch = (cx: number, cz: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = rotY;
    group.add(g);

    const wallGeo = createRacetrackWallGeometry(5.6, 2.6, 0.32, 2.1);
    addMesh(g, wallGeo, mTankBlue, 0, 0, 0);

    const waterGeo = createRacetrackWaterGeometry(5.6, 2.28);
    const waterMesh = addMesh(g, waterGeo, mWaterAeration, 0, 1.75, 0);
    waterMesh.castShadow = false;

    // Center baffle wall
    addMesh(g, new THREE.BoxGeometry(5.4, 2.05, 0.24), mTankConcrete, 0, 1.02, 0);
    // Inspection bridge across ditch
    addMesh(g, new THREE.BoxGeometry(1.1, 0.16, 5.4), mSteel, 0.4, 2.2, 0);
    addMesh(g, new THREE.BoxGeometry(0.06, 0.7, 5.4), mSteelDark, -0.1, 2.6, 0);
    addMesh(g, new THREE.BoxGeometry(0.06, 0.7, 5.4), mSteelDark, 0.9, 2.6, 0);

    // Surface aerator rotors (2 rotors)
    const rotors: THREE.Mesh[] = [];
    [-1.4, 1.4].forEach((rz) => {
      const rotor = addMesh(
        g,
        new THREE.CylinderGeometry(0.28, 0.28, 1.4, 12),
        mSteelDark,
        0.4,
        1.88,
        rz
      );
      rotor.rotation.z = Math.PI / 2;
      rotors.push(rotor);
    });

    return { g, rotors, waterMesh };
  };

  // Ditch 1 (Kiri Atas) & Ditch 2 (Kanan Bawah)
  const ditch1 = buildOxidationDitch(-7.4, -7.2, 0);
  const ditch2 = buildOxidationDitch(3.8, 7.6, 0);

  // =========================================================================
  // 5. SECONDARY CLARIFIER 1 & 2 (2 Bak Bundar + Rotating Bridge Scraper)
  // =========================================================================
  const buildClarifier = (cx: number, cz: number) => {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    group.add(g);

    // Outer circular wall (hollow look using ring + inner water disk)
    const outerCyl = new THREE.CylinderGeometry(3.2, 3.2, 1.8, 32, 1, true);
    addMesh(g, outerCyl, mTankConcrete, 0, 0.9, 0);
    const rimGeo = new THREE.TorusGeometry(3.12, 0.16, 10, 36);
    const rim = addMesh(g, rimGeo, mTankConcrete, 0, 1.8, 0);
    rim.rotation.x = Math.PI / 2;

    // Clarified water surface
    const water = addMesh(
      g,
      new THREE.CylinderGeometry(3.04, 3.04, 0.1, 32),
      mWaterClarifier,
      0,
      1.52,
      0
    );
    water.castShadow = false;

    // Center feedwell column
    addMesh(g, new THREE.CylinderGeometry(0.45, 0.45, 1.9, 16), mSteel, 0, 0.95, 0);

    // Rotating bridge scraper
    const bridge = new THREE.Group();
    bridge.position.set(0, 1.92, 0);
    g.add(bridge);
    addMesh(bridge, new THREE.BoxGeometry(3.2, 0.12, 0.55), mSteel, 1.5, 0, 0);
    addMesh(bridge, new THREE.BoxGeometry(3.2, 0.05, 0.05), mSteelDark, 1.5, 0.45, 0.25);
    addMesh(bridge, new THREE.BoxGeometry(3.2, 0.05, 0.05), mSteelDark, 1.5, 0.45, -0.25);

    return { g, bridge };
  };

  const clar1 = buildClarifier(-1.8, -9.2);
  const clar2 = buildClarifier(9.6, -1.2);

  // =========================================================================
  // 6. TANGKI SLUDGE HOLDING (Silinder Tertutup Besar ke-2, Kanan Belakang)
  // =========================================================================
  const sludgeG = new THREE.Group();
  group.add(sludgeG);
  addMesh(sludgeG, new THREE.CylinderGeometry(2.7, 2.7, 3.2, 28), mTankBlue, 9.4, 1.6, -7.2);
  addMesh(sludgeG, new THREE.CylinderGeometry(2.8, 2.8, 0.14, 28), mTankConcrete, 9.4, 3.22, -7.2);
  addMesh(sludgeG, new THREE.BoxGeometry(1.0, 0.35, 1.0), mSteelDark, 9.4, 3.45, -7.2);
  const slRail = addMesh(
    sludgeG,
    new THREE.TorusGeometry(2.68, 0.03, 6, 28),
    mSteelDark,
    9.4,
    3.88,
    -7.2
  );
  slRail.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addMesh(
      sludgeG,
      new THREE.CylinderGeometry(0.028, 0.028, 0.6, 6),
      mSteelDark,
      9.4 + Math.cos(a) * 2.68,
      3.58,
      -7.2 + Math.sin(a) * 2.68
    );
  }

  // =========================================================================
  // 7. GEDUNG KONTROL, LAB & RUMAH BLOWER (Atap Pelana Terakota + Detail Ringan)
  // =========================================================================
  const ctrlG = new THREE.Group();
  ctrlG.position.set(-1.6, 0, 0.2);
  group.add(ctrlG);

  const mWindowFrame = M('#59646b', 0.78);
  const mGlass = M('#26323a', 0.35);
  const mPlinth = M('#9aa2a6', 0.92);

  // Concrete base plinth / sidewalk apron around building
  addMesh(ctrlG, new THREE.BoxGeometry(12.2, 0.14, 4.0), mPlinth, 0, 0.07, 0);

  // Main building body
  addMesh(ctrlG, new THREE.BoxGeometry(11.4, 2.55, 3.2), mWallWhite, 0, 1.38, 0);

  // Triangular gable prism under roof so walls meet roof cleanly
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.6, 0);
  gableShape.lineTo(1.6, 0);
  gableShape.lineTo(0, 0.95);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 11.4,
    bevelEnabled: false,
  });
  gableGeo.rotateY(Math.PI / 2);
  addMesh(ctrlG, gableGeo, mWallWhite, -5.7, 2.65, 0);

  // Properly pitched terracotta gable roof slopes (negative X rot on -Z side, positive X rot on +Z side)
  const roofPitch = Math.atan2(0.95, 1.6); // ~0.535 rad matching gable prism
  const roofL = addMesh(
    ctrlG,
    new THREE.BoxGeometry(12.0, 0.12, 2.18),
    mRoofTerra,
    0,
    3.08,
    -0.93
  );
  roofL.rotation.x = -roofPitch;

  const roofR = addMesh(
    ctrlG,
    new THREE.BoxGeometry(12.0, 0.12, 2.18),
    mRoofTerra,
    0,
    3.08,
    0.93
  );
  roofR.rotation.x = roofPitch;

  // Ridge cap & roof ventilator cowls (blower house exhausts)
  addMesh(ctrlG, new THREE.BoxGeometry(12.04, 0.14, 0.24), mRoofTerra, 0, 3.63, 0);
  [-3.2, 0.0, 3.2].forEach((vx) => {
    addMesh(ctrlG, new THREE.CylinderGeometry(0.18, 0.22, 0.28, 10), mSteel, vx, 3.8, 0);
  });

  // Side utility/lab annex wing on the right end (matches aerial photo silhouette)
  addMesh(ctrlG, new THREE.BoxGeometry(2.2, 2.15, 1.6), mWallWhite, 4.1, 1.18, -2.2);
  const wingRoof = addMesh(
    ctrlG,
    new THREE.BoxGeometry(2.5, 0.1, 1.9),
    mRoofTerra,
    4.1,
    2.36,
    -2.25
  );
  wingRoof.rotation.x = -0.22;

  // Framed windows (front & back facades) + entrance door & canopy
  for (let wx = -4.2; wx <= 4.2; wx += 2.1) {
    if (Math.abs(wx) < 0.5) continue; // reserve center for main entrance door
    // Front windows
    addMesh(ctrlG, new THREE.BoxGeometry(1.18, 0.96, 0.06), mWindowFrame, wx, 1.55, 1.61);
    addMesh(ctrlG, new THREE.BoxGeometry(1.02, 0.8, 0.08), mGlass, wx, 1.55, 1.62);
    // Back windows
    addMesh(ctrlG, new THREE.BoxGeometry(1.18, 0.96, 0.06), mWindowFrame, wx, 1.55, -1.61);
    addMesh(ctrlG, new THREE.BoxGeometry(1.02, 0.8, 0.08), mGlass, wx, 1.55, -1.62);
  }
  // Main entrance double door + canopy + steps
  addMesh(ctrlG, new THREE.BoxGeometry(1.45, 2.05, 0.08), mWindowFrame, 0, 1.12, 1.61);
  addMesh(ctrlG, new THREE.BoxGeometry(1.25, 1.9, 0.1), mSteelDark, 0, 1.08, 1.62);
  addMesh(ctrlG, new THREE.BoxGeometry(2.1, 0.08, 0.75), mSteel, 0, 2.26, 1.95);
  // Outdoor AC / blower louver units on side wall
  addMesh(ctrlG, new THREE.BoxGeometry(0.28, 0.65, 0.9), mSteel, -5.82, 1.3, 0.6);
  addMesh(ctrlG, new THREE.BoxGeometry(0.28, 0.65, 0.9), mSteel, -5.82, 1.3, -0.6);

  // =========================================================================
  // 8. SALURAN OUTLET & STASIUN SPARING-01 (Kanan Bawah tepi sungai)
  // =========================================================================
  const sparingG = new THREE.Group();
  sparingG.position.set(14.5, 0, 5.2);
  group.add(sparingG);
  // Concrete U-channel extending into receiving river (separate floor & side walls to prevent z-fighting)
  addMesh(sparingG, new THREE.BoxGeometry(5.6, 0.34, 1.3), mTankConcrete, 0.8, 0.17, 0);
  addMesh(sparingG, new THREE.BoxGeometry(5.6, 0.36, 0.18), mTankConcrete, 0.8, 0.52, -0.56);
  addMesh(sparingG, new THREE.BoxGeometry(5.6, 0.36, 0.18), mTankConcrete, 0.8, 0.52, 0.56);
  addMesh(sparingG, new THREE.BoxGeometry(0.18, 0.36, 0.94), mTankConcrete, -1.91, 0.52, 0);
  addMesh(sparingG, new THREE.BoxGeometry(5.38, 0.16, 0.92), mWaterOutlet, 0.88, 0.44, 0);
  // Mini SPARING-01 station platform & pole
  addMesh(sparingG, new THREE.BoxGeometry(1.8, 0.25, 1.8), mTankConcrete, -0.8, 0.15, -1.6);
  addMesh(sparingG, new THREE.CylinderGeometry(0.06, 0.06, 2.6, 12), mSteel, -0.8, 1.4, -1.6);
  addMesh(sparingG, new THREE.BoxGeometry(0.55, 0.65, 0.35), mWallWhite, -0.8, 1.4, -1.35);
  const spSolar = addMesh(
    sparingG,
    new THREE.BoxGeometry(1.0, 0.05, 0.7),
    mSolarCell,
    -0.8,
    2.75,
    -1.6
  );
  spSolar.rotation.x = 0.45;
  // Sampling arm into outlet channel
  addMesh(sparingG, new THREE.BoxGeometry(0.1, 0.1, 1.6), mSteelDark, -0.4, 0.85, -0.7);
  addMesh(sparingG, new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), mPipeClean, -0.4, 0.52, 0);

  // =========================================================================
  // 9. JARINGAN PIPA PENGHUBUNG ANTAR UNIT
  // =========================================================================
  const addPipe = (pts: Array<[number, number, number]>, mat: THREE.Material, radius = 0.1) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = reg(new THREE.TubeGeometry(curve, 24, radius, 8, false));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    group.add(mesh);
  };

  // Inlet -> Equalization
  addPipe(
    [
      [-10.8, 0.4, 10.5],
      [-10.8, 0.4, 4.8],
      [-3.5, 0.4, -5.2],
      [0.5, 0.6, -8.5],
    ],
    mPipeRaw,
    0.12
  );
  // Equalization -> Chemical & Aeration 1/2
  addPipe(
    [
      [3.2, 0.6, -6.5],
      [3.2, 0.4, -4.5],
      [-4.2, 0.6, -5.5],
    ],
    mPipeRaw,
    0.11
  );
  addPipe(
    [
      [6.2, 0.6, -7.8],
      [8.5, 0.6, 2.0],
      [9.2, 0.8, 3.0],
    ],
    mPipeChem,
    0.09
  );
  // Chemical -> Aeration 2
  addPipe(
    [
      [8.2, 0.6, 3.5],
      [6.5, 0.6, 5.8],
    ],
    mPipeRaw,
    0.11
  );
  // Aeration 1 -> Clarifier 1
  addPipe(
    [
      [-4.2, 1.1, -8.2],
      [-3.4, 1.1, -8.8],
    ],
    mPipeAerationOrRaw(mPipeRaw),
    0.11
  );
  // Aeration 2 -> Clarifier 2
  addPipe(
    [
      [7.2, 1.1, 6.0],
      [9.2, 1.1, 2.0],
    ],
    mPipeRaw,
    0.11
  );
  // Clarifier 1 & 2 -> Outlet SPARING
  addPipe(
    [
      [1.2, 0.9, -9.0],
      [11.5, 0.7, -2.5],
      [13.0, 0.6, 4.8],
    ],
    mPipeClean,
    0.12
  );
  addPipe(
    [
      [11.8, 0.9, 0.2],
      [13.0, 0.6, 4.8],
    ],
    mPipeClean,
    0.12
  );
  // Clarifier Sludge (WAS) -> Sludge Holding
  addPipe(
    [
      [1.0, 0.45, -9.2],
      [6.8, 0.45, -7.2],
    ],
    mPipeSludge,
    0.09
  );
  addPipe(
    [
      [9.6, 0.45, -4.2],
      [9.4, 0.45, -5.0],
    ],
    mPipeSludge,
    0.09
  );

  function mPipeAerationOrRaw(mat: THREE.Material) {
    return mat;
  }

  // =========================================================================
  // 10. RAYCASTING & UNIT GROUPS MAP
  // =========================================================================
  const unitGroups: Record<Exclude<IpalUnitId, 'all'>, THREE.Group> = {
    inlet: inletG,
    equalization: eqG,
    chemical: chemG,
    aeration_1: ditch1.g,
    aeration_2: ditch2.g,
    clarifier_1: clar1.g,
    clarifier_2: clar2.g,
    sludge: sludgeG,
    control_building: ctrlG,
    sparing_outlet: sparingG,
  };

  const pickList: THREE.Object3D[] = [];
  (Object.keys(unitGroups) as Array<Exclude<IpalUnitId, 'all'>>).forEach((unitId) => {
    unitGroups[unitId].traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.unitId = unitId;
        pickList.push(obj);
      }
    });
  });

  const updateAnimations = (t: number, dt: number, animate: boolean) => {
    if (!animate) return;
    // Rotate clarifier bridge scrapers slowly
    clar1.bridge.rotation.y += dt * 0.14;
    clar2.bridge.rotation.y -= dt * 0.14;

    // Rotate oxidation ditch surface aerators
    ditch1.rotors.forEach((r) => {
      r.rotation.x += dt * 3.2;
    });
    ditch2.rotors.forEach((r) => {
      r.rotation.x += dt * 3.2;
    });

    // Gentle vertical aeration surface ripple
    ditch1.waterMesh.position.y = 1.75 + Math.sin(t * 2.5) * 0.012;
    ditch2.waterMesh.position.y = 1.75 + Math.cos(t * 2.5) * 0.012;
  };

  const setTheme = (isDark: boolean) => {
    mTankBlue.color.set(isDark ? '#4a6472' : '#b8d4e0');
    mTankConcrete.color.set(isDark ? '#545d63' : '#c6cdd0');
    mWallWhite.color.set(isDark ? '#70787e' : '#dce2e4');
    mRoofTerra.color.set(isDark ? '#7d4431' : '#b56649');
    mWaterInlet.color.set(isDark ? '#3a2b30' : '#58444a');
    mWaterAeration.color.set(isDark ? '#4d3e2d' : '#7a6349');
    mWaterClarifier.color.set(isDark ? '#253c40' : '#395a5f');
    mWaterOutlet.color.set(isDark ? '#2e515e' : '#4d7f91');
  };

  return { group, unitGroups, pickList, updateAnimations, setTheme };
}
