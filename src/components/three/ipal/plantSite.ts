import * as THREE from 'three';
import {
  createDropletTexture,
  createFlowTexture,
  createForestTreesGroup,
  createInstancedGrass,
} from '../forestEnvironment';

export interface PlantSiteHandle {
  group: THREE.Group;
  setTheme: (isDark: boolean) => void;
  update: (t: number, dt: number, animate: boolean) => void;
}

/**
 * Membangun lingkungan kawasan IPAL menggunakan aset SPARING (/forest/):
 * - Tanah luar (/forest/soil.jpg) terbelah rapi di sekitar kanal sungai agar sungai terbuka
 * - Sungai mengalir dengan flow texture, gelombang, dan percikan buih di outlet SPARING
 * - Rumput bergoyang angin (instanced grass) & pohon 3D bercabang realistis di sekeliling kawasan
 * - Jalan aspal loop internal, jalan akses kerikil, & pagar keliling kawasan
 */
export function createIpalPlantSite(
  texLoader: THREE.TextureLoader,
  disposables: Array<{ dispose: () => void }>
): PlantSiteHandle {
  const group = new THREE.Group();

  const reg = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Soil Terrain from SPARING (/forest/soil.jpg) — split around river corridor (x: 17.35 .. 21.85)
  const soilTex = texLoader.load('/forest/soil.jpg');
  soilTex.colorSpace = THREE.SRGBColorSpace;
  soilTex.wrapS = soilTex.wrapT = THREE.RepeatWrapping;
  soilTex.repeat.set(22, 22);
  reg(soilTex);

  const outerSoilMat = reg(
    new THREE.MeshStandardMaterial({
      map: soilTex,
      color: '#d8d2c6',
      roughness: 0.96,
      metalness: 0,
    })
  );

  // West terrain: x from -75 to 17.35 (width = 92.35, center = -28.825)
  const westGeo = reg(new THREE.PlaneGeometry(92.35, 150));
  const westGround = new THREE.Mesh(westGeo, outerSoilMat);
  westGround.rotation.x = -Math.PI / 2;
  westGround.position.set(-28.825, -0.02, 0);
  westGround.receiveShadow = true;
  group.add(westGround);

  // East terrain across river: x from 21.85 to 75 (width = 53.15, center = 48.425)
  const eastGeo = reg(new THREE.PlaneGeometry(53.15, 150));
  const eastGround = new THREE.Mesh(eastGeo, outerSoilMat);
  eastGround.rotation.x = -Math.PI / 2;
  eastGround.position.set(48.425, -0.02, 0);
  eastGround.receiveShadow = true;
  group.add(eastGround);

  // 2. Compound Materials
  const grassPadMat = reg(
    new THREE.MeshStandardMaterial({ color: '#587846', roughness: 0.94, metalness: 0 })
  );
  const roadMat = reg(
    new THREE.MeshStandardMaterial({ color: '#565f66', roughness: 0.92, metalness: 0 })
  );
  const gravelRoadMat = reg(
    new THREE.MeshStandardMaterial({ color: '#b4afa4', roughness: 0.95, metalness: 0 })
  );
  const fenceMat = reg(
    new THREE.MeshStandardMaterial({ color: '#454e54', roughness: 0.85, metalness: 0 })
  );
  const bankMat = reg(
    new THREE.MeshStandardMaterial({ color: '#8f9a9a', roughness: 0.93, metalness: 0 })
  );
  const riverBedMat = reg(
    new THREE.MeshStandardMaterial({ color: '#39464d', roughness: 0.96, metalness: 0 })
  );

  // Perimeter gravel access road (west and south edges, stopping before river embankment)
  const gravelSouthGeo = reg(new THREE.BoxGeometry(36.2, 0.04, 3.0));
  const gravelSouth = new THREE.Mesh(gravelSouthGeo, gravelRoadMat);
  gravelSouth.position.set(-0.9, 0.0, 16.2);
  gravelSouth.receiveShadow = true;
  group.add(gravelSouth);

  const gravelWestGeo = reg(new THREE.BoxGeometry(3.0, 0.04, 36.2));
  const gravelWest = new THREE.Mesh(gravelWestGeo, gravelRoadMat);
  gravelWest.position.set(-18.2, 0.0, -0.4);
  gravelWest.receiveShadow = true;
  group.add(gravelWest);

  // Green grass compound pad (33m x 29m)
  const grassGeo = reg(new THREE.BoxGeometry(33, 0.05, 29));
  const grassPad = new THREE.Mesh(grassGeo, grassPadMat);
  grassPad.position.set(0, 0.01, 0);
  grassPad.receiveShadow = true;
  group.add(grassPad);

  // Internal asphalt loop road
  const addRoadSeg = (w: number, d: number, x: number, z: number) => {
    const geo = reg(new THREE.BoxGeometry(w, 0.03, d));
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.position.set(x, 0.045, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  addRoadSeg(3.2, 10.5, -10.5, 9.8);
  addRoadSeg(17.5, 3.2, -1.5, 3.6);
  addRoadSeg(14.5, 2.8, -1.5, -3.6);
  addRoadSeg(2.8, 9.5, -9.2, 0.0);
  addRoadSeg(4.4, 9.8, 5.2, 0.0);
  addRoadSeg(6.2, 3.2, 7.6, -3.2);

  // Perimeter Fence Posts (Instanced)
  const postGeo = reg(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6));
  const fencePositions: Array<[number, number]> = [];
  const minX = -16.3;
  const maxX = 16.3;
  const minZ = -14.3;
  const maxZ = 14.3;

  for (let x = minX; x <= maxX; x += 2.7) {
    if (Math.abs(x - -10.5) > 2.0) {
      fencePositions.push([x, maxZ]);
    }
    fencePositions.push([x, minZ]);
  }
  for (let z = minZ + 2.7; z <= maxZ - 2.7; z += 2.7) {
    fencePositions.push([minX, z]);
    fencePositions.push([maxX, z]);
  }

  const postsInst = new THREE.InstancedMesh(postGeo, fenceMat, fencePositions.length);
  const dummy = new THREE.Object3D();
  fencePositions.forEach(([px, pz], idx) => {
    dummy.position.set(px, 0.68, pz);
    dummy.updateMatrix();
    postsInst.setMatrixAt(idx, dummy.matrix);
  });
  postsInst.castShadow = true;
  group.add(postsInst);

  const addRail = (w: number, d: number, x: number, z: number) => {
    const geo = reg(new THREE.BoxGeometry(w, 0.04, d));
    const m = new THREE.Mesh(geo, fenceMat);
    m.position.set(x, 1.25, z);
    group.add(m);
  };
  addRail(32.6, 0.04, 0, minZ);
  addRail(0.04, 28.6, minX, 0);
  addRail(0.04, 28.6, maxX, 0);
  addRail(3.8, 0.04, -14.4, maxZ);
  addRail(24.6, 0.04, 4.0, maxZ);

  // 3. OPEN FLOWING RIVER CHANNEL (x: 17.35 .. 21.85, visible & using SPARING flow texture + splashes)
  const riverBedGeo = reg(new THREE.PlaneGeometry(4.6, 150));
  const riverBed = new THREE.Mesh(riverBedGeo, riverBedMat);
  riverBed.rotation.x = -Math.PI / 2;
  riverBed.position.set(19.6, -0.45, 0);
  riverBed.receiveShadow = true;
  group.add(riverBed);

  // Concrete embankments along both river edges
  const bankGeo = reg(new THREE.BoxGeometry(0.36, 0.55, 150));
  const bankL = new THREE.Mesh(bankGeo, bankMat);
  bankL.position.set(17.35, -0.05, 0);
  bankL.receiveShadow = true;
  group.add(bankL);

  const bankR = new THREE.Mesh(bankGeo, bankMat);
  bankR.position.set(21.85, -0.05, 0);
  bankR.receiveShadow = true;
  group.add(bankR);

  // Flowing water surface rotated so texture scrolls along +Z
  const flowTex = createFlowTexture(disposables);
  flowTex.repeat.set(9, 1.6);
  const riverWaterMat = reg(
    new THREE.MeshStandardMaterial({
      color: '#648da0',
      map: flowTex,
      roughness: 0.38,
      metalness: 0.04,
    })
  );
  const riverWaterGeo = reg(new THREE.PlaneGeometry(96, 4.2, 120, 16));
  const riverWater = new THREE.Mesh(riverWaterGeo, riverWaterMat);
  riverWater.rotation.x = -Math.PI / 2;
  riverWater.rotation.z = -Math.PI / 2; // local +X becomes world +Z
  riverWater.position.set(19.6, 0.04, 0);
  riverWater.receiveShadow = true;
  group.add(riverWater);

  const baseRiverPos = Float32Array.from(riverWaterGeo.attributes.position.array);

  // Outlet discharge splash & river foam flecks
  const particleCount = 140;
  const spPositions = new Float32Array(particleCount * 3);
  const spVelocities = new Float32Array(particleCount * 3);
  const spAges = new Float32Array(particleCount);
  const spLifetimes = new Float32Array(particleCount);

  let pSeed = 823;
  const pRand = () => {
    pSeed = (pSeed * 16807) % 2147483647;
    return pSeed / 2147483647;
  };

  const respawnParticle = (i: number, randomAge = false) => {
    const isOutletSplash = i < 75;
    if (isOutletSplash) {
      // Turbulence where SPARING outlet channel meets the river (x ~ 17.8, z ~ 5.2)
      spPositions[i * 3] = 17.6 + pRand() * 0.6;
      spPositions[i * 3 + 1] = 0.08 + pRand() * 0.08;
      spPositions[i * 3 + 2] = 4.75 + pRand() * 0.9;
      spVelocities[i * 3] = 0.65 + pRand() * 0.8;
      spVelocities[i * 3 + 1] = 0.4 + pRand() * 0.7;
      spVelocities[i * 3 + 2] = 0.55 + pRand() * 0.7;
      spLifetimes[i] = 0.45 + pRand() * 0.45;
    } else {
      // Drifting surface foam flecks along river
      spPositions[i * 3] = 17.9 + pRand() * 3.4;
      spPositions[i * 3 + 1] = 0.075;
      spPositions[i * 3 + 2] = -24 + pRand() * 48;
      spVelocities[i * 3] = (pRand() - 0.5) * 0.08;
      spVelocities[i * 3 + 1] = 0;
      spVelocities[i * 3 + 2] = 1.2 + pRand() * 0.7;
      spLifetimes[i] = 1.8 + pRand() * 1.6;
    }
    spAges[i] = randomAge ? pRand() * spLifetimes[i] : 0;
  };

  for (let i = 0; i < particleCount; i++) respawnParticle(i, true);

  const splashGeo = reg(new THREE.BufferGeometry());
  splashGeo.setAttribute('position', new THREE.BufferAttribute(spPositions, 3));
  const dropletTex = createDropletTexture(disposables);
  const splashMat = reg(
    new THREE.PointsMaterial({
      map: dropletTex,
      color: '#eef6fa',
      size: 0.16,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  const splashPoints = new THREE.Points(splashGeo, splashMat);
  group.add(splashPoints);

  // 4. SPARING INSTANCED WIND-SWAYING GRASS (Outside compound & riverbanks)
  const grassSystem = createInstancedGrass(texLoader, disposables, {
    fieldSize: 78,
    targetBlades: 16000,
    excludeFn: (x, z) => {
      // Exclude river corridor & embankments
      if (x > 16.9 && x < 22.3) return true;
      // Exclude inside WWTP compound (handled by trimmed lawn pad) & gravel roads
      if (x > -20.2 && x < 16.8 && z > -15.2 && z < 18.2) return true;
      return false;
    },
  });
  group.add(grassSystem.mesh);

  // 5. SPARING REALISTIC BRANCHING 3D TREES (Surrounding WWTP perimeter & across river)
  const treesSystem = createForestTreesGroup(disposables, {
    targetTrees: 62,
    minDist: 17.5,
    maxDist: 44.0,
    excludeFn: (x, z) => {
      // Exclude river corridor
      if (x > 16.0 && x < 23.2) return true;
      // Exclude inside WWTP compound & gravel roads
      if (x > -21.0 && x < 17.5 && z > -16.5 && z < 19.5) return true;
      return false;
    },
  });
  group.add(treesSystem.group);

  const update = (t: number, dt: number, animate: boolean) => {
    if (animate) {
      const safeDt = Math.min(dt, 0.05);
      flowTex.offset.x -= safeDt * 0.36;
      flowTex.offset.y = Math.sin(t * 0.65) * 0.03;

      const posAttr = riverWaterGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = baseRiverPos[i * 3];
        const vy = baseRiverPos[i * 3 + 1];
        const h =
          Math.sin(vx * 1.1 - t * 2.5 + vy * 0.8) * 0.025 +
          Math.cos(vx * 2.2 - t * 3.8 - vy * 1.3) * 0.012;
        posAttr.setZ(i, h);
      }
      posAttr.needsUpdate = true;
      riverWaterGeo.computeVertexNormals();

      const spAttr = splashGeo.attributes.position as THREE.BufferAttribute;
      const arr = spAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        spAges[i] += safeDt;
        if (spAges[i] >= spLifetimes[i]) {
          respawnParticle(i, false);
        } else {
          arr[i * 3] += spVelocities[i * 3] * safeDt;
          arr[i * 3 + 1] += spVelocities[i * 3 + 1] * safeDt;
          arr[i * 3 + 2] += spVelocities[i * 3 + 2] * safeDt;
          if (i < 75) {
            spVelocities[i * 3 + 1] -= 2.8 * safeDt;
            if (arr[i * 3 + 1] < 0.06) {
              arr[i * 3 + 1] = 0.06;
              spVelocities[i * 3 + 1] = Math.abs(spVelocities[i * 3 + 1]) * 0.25;
            }
          }
        }
      }
      spAttr.needsUpdate = true;
      grassSystem.update(t);
    }
  };

  const setTheme = (isDark: boolean) => {
    outerSoilMat.color.set(isDark ? '#6e7375' : '#d8d2c6');
    grassPadMat.color.set(isDark ? '#2a3c27' : '#587846');
    roadMat.color.set(isDark ? '#2f3439' : '#565f66');
    gravelRoadMat.color.set(isDark ? '#4a4c49' : '#b4afa4');
    fenceMat.color.set(isDark ? '#66727a' : '#454e54');
    bankMat.color.set(isDark ? '#3c4d55' : '#8f9a9a');
    riverBedMat.color.set(isDark ? '#1a2328' : '#39464d');
    riverWaterMat.color.set(isDark ? '#3c5e6e' : '#648da0');
    splashMat.color.set(isDark ? '#a8c2cf' : '#eef6fa');
    splashMat.opacity = isDark ? 0.52 : 0.78;
    grassSystem.setDarkMode(isDark);
    treesSystem.setDarkMode(isDark);
  };

  return { group, setTheme, update };
}
