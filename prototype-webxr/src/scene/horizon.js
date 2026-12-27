import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Cyberpunk-2077 inspired 360-degree metropolis horizon:
 * - InstancedMesh skyline (108 tiered skyscrapers in 1 draw call!)
 * - Glowing cyan / amber / magenta neon strips & window bands
 * - Iconic Colonius-style communications spire & distant cable-stayed bridge
 * - 5 rotating wind turbines with blinking aviation beacons
 * - 2 lattice 110kV power pylons with sagging catenary cables feeding the substation
 */
export function buildCyberHorizon(scene, cloudTexture) {
  const group = new THREE.Group();
  scene.add(group);

  const rand = mulberry32(2077);
  const beacons = [];
  const windRotors = [];
  const clouds = [];

  // === 1. InstancedMesh Cyberpunk Skyline Ring ===
  const towerCount = 108;
  const towerGeo = new THREE.BoxGeometry(1, 1, 1);
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x162033,
    roughness: 0.42,
    metalness: 0.65,
  });
  const towers = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);

  const neonGeo = new THREE.BoxGeometry(1, 1, 1);
  const neonMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const maxNeon = towerCount * 3;
  const neons = new THREE.InstancedMesh(neonGeo, neonMat, maxNeon);
  const neonColors = [
    new THREE.Color(0.22, 1.1, 1.55), // cyan
    new THREE.Color(1.45, 0.92, 0.25), // warm amber
    new THREE.Color(1.45, 0.25, 0.72), // subtle night-city magenta
  ];

  const dummy = new THREE.Object3D();
  let nIdx = 0;

  for (let i = 0; i < towerCount; i++) {
    const angle = (i / towerCount) * Math.PI * 2 + (rand() - 0.5) * 0.03;
    const dist = 92 + rand() * 58;
    const w = 5.5 + rand() * 9.5;
    const d = 5.5 + rand() * 9.5;
    const isHero = rand() > 0.82;
    const h = isHero ? 42 + rand() * 34 : 16 + rand() * 28;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    dummy.position.set(x, h / 2 - 0.5, z);
    dummy.rotation.set(0, -angle, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);

    // Horizontal roof crown accent + vertical mega-strip
    const cPick = neonColors[i % neonColors.length];
    dummy.position.set(x, h - 1.4, z);
    dummy.scale.set(w + 0.3, 0.55, d + 0.3);
    dummy.updateMatrix();
    neons.setMatrixAt(nIdx, dummy.matrix);
    neons.setColorAt(nIdx, cPick);
    nIdx++;

    const sideOffX = Math.cos(angle + Math.PI / 2) * (w * 0.26);
    const sideOffZ = Math.sin(angle + Math.PI / 2) * (w * 0.26);
    const inwardX = x - Math.cos(angle) * (d * 0.52);
    const inwardZ = z - Math.sin(angle) * (d * 0.52);
    dummy.position.set(inwardX + sideOffX, h * 0.52, inwardZ + sideOffZ);
    dummy.scale.set(0.32, h * 0.72, 0.32);
    dummy.updateMatrix();
    neons.setMatrixAt(nIdx, dummy.matrix);
    neons.setColorAt(nIdx, neonColors[(i + 1) % neonColors.length]);
    nIdx++;

    // Mid-tower horizontal lit band
    dummy.position.set(inwardX, h * (0.35 + rand() * 0.4), inwardZ);
    dummy.scale.set(w * 0.78, 0.65, 0.3);
    dummy.updateMatrix();
    neons.setMatrixAt(nIdx, dummy.matrix);
    neons.setColorAt(nIdx, neonColors[(i + 2) % neonColors.length]);
    nIdx++;
  }
  towers.instanceMatrix.needsUpdate = true;
  neons.count = nIdx;
  neons.instanceMatrix.needsUpdate = true;
  if (neons.instanceColor) neons.instanceColor.needsUpdate = true;
  group.add(towers);
  group.add(neons);

  // === 2. Iconic Colonius-style Communications Spire ===
  const spire = new THREE.Group();
  spire.position.set(58, 0, -96);
  const spireMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.0, 68, 16), spireMat);
  shaft.position.y = 34;
  spire.add(shaft);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 3.2, 7.5, 20), spireMat);
  pod.position.y = 48;
  spire.add(pod);
  const podRing = new THREE.Mesh(
    new THREE.TorusGeometry(6.9, 0.35, 8, 28).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.25, 1.7), toneMapped: false })
  );
  podRing.position.y = 49.5;
  spire.add(podRing);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.6, 26, 8), spireMat);
  antenna.position.y = 81;
  spire.add(antenna);
  const topBeaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.18, 0.18), toneMapped: false });
  const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 10), topBeaconMat);
  topBeacon.position.y = 94.5;
  spire.add(topBeacon);
  beacons.push(topBeaconMat);
  group.add(spire);

  // === 3. Distant Illuminated Cable-Stayed Bridge ===
  const bridge = new THREE.Group();
  bridge.position.set(-55, 0, -86);
  bridge.rotation.y = 0.32;
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(64, 1.1, 4.0),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
  );
  deck.position.y = 7.5;
  bridge.add(deck);
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.35 });
  const cableMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 1.15, 1.5), toneMapped: false });
  for (const px of [-14, 14]) {
    const py = new THREE.Mesh(new THREE.BoxGeometry(1.4, 28, 1.4), pylonMat);
    py.position.set(px, 14, 0);
    bridge.add(py);
    for (let s = -1; s <= 1; s += 2) {
      for (let k = 1; k <= 3; k++) {
        const curve = new THREE.LineCurve3(
          new THREE.Vector3(px, 26.5, 0),
          new THREE.Vector3(px + s * k * 5.2, 8.0, 0)
        );
        bridge.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.09, 4, false), cableMat));
      }
    }
  }
  group.add(bridge);

  // === 4. Distant Rolling Hills + 5 Wind Turbines ===
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x305236, roughness: 0.98 });
  const hills = [
    { x: -46, z: -58, r: 34, sy: 0.24 },
    { x: 6, z: -66, r: 42, sy: 0.28 },
    { x: 56, z: -54, r: 32, sy: 0.22 },
    { x: -50, z: 56, r: 30, sy: 0.2 },
    { x: 26, z: 58, r: 34, sy: 0.22 },
  ];
  for (const h of hills) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(h.r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillMat);
    m.scale.set(1.25, h.sy, 0.85);
    m.position.set(h.x, -0.5, h.z);
    group.add(m);
  }

  const wtMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f6, roughness: 0.35, metalness: 0.2 });
  const wtSpecs = [
    [-38, 4.5, -52, 1.0],
    [-12, 6.2, -62, 1.2],
    [16, 6.0, -64, 1.05],
    [34, 4.2, -54, 0.95],
    [52, 3.8, -42, 0.9],
  ];
  for (const [x, y, z, sc] of wtSpecs) {
    const wt = new THREE.Group();
    wt.position.set(x, y, z);
    wt.scale.setScalar(sc);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.62, 20, 12), wtMat);
    tower.position.y = 10;
    wt.add(tower);
    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 2.4), wtMat);
    nacelle.position.set(0, 20.2, 0.25);
    wt.add(nacelle);
    const bMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.16, 0.16), toneMapped: false });
    const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bMat);
    bMesh.position.set(0, 21.0, -0.5);
    wt.add(bMesh);
    beacons.push(bMat);

    const rotor = new THREE.Group();
    rotor.position.set(0, 20.2, 1.52);
    rotor.add(new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 10).rotateX(Math.PI / 2), wtMat));
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7.8, 0.1), wtMat);
      blade.position.y = 4.0;
      const holder = new THREE.Group();
      holder.rotation.z = (b * Math.PI * 2) / 3;
      holder.add(blade);
      rotor.add(holder);
    }
    wt.add(rotor);
    group.add(wt);
    windRotors.push(rotor);
  }

  // === 5. Two 110kV Lattice Power Pylons with Sagging Catenary Lines ===
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.35 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const pylonCoords = [
    [-26, -24],
    [-26, -52],
  ];
  for (const [px, pz] of pylonCoords) {
    const p = new THREE.Group();
    p.position.set(px, 0, pz);
    for (const [cx, cz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 16.5, 6), steelMat);
      leg.position.set(cx * 0.65, 8.25, cz * 0.65);
      leg.rotation.z = cx * 0.055;
      leg.rotation.x = -cz * 0.055;
      p.add(leg);
    }
    for (const ay of [11.5, 14.5]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 0.28), steelMat);
      arm.position.y = ay;
      p.add(arm);
    }
    group.add(p);
  }

  // Sagging cables between pylon 2 -> pylon 1 -> substation roof
  for (const ox of [-2.8, 2.8]) {
    const c1 = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-26 + ox, 11.5, -52),
      new THREE.Vector3(-26 + ox, 9.6, -38),
      new THREE.Vector3(-26 + ox, 11.5, -24)
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(c1, 14, 0.045, 5, false), wireMat));

    const c2 = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-26 + ox, 11.5, -24),
      new THREE.Vector3(-25.5 + ox * 0.4, 6.2, -14.5),
      new THREE.Vector3(-25 + ox * 0.2, 3.65, -7.2)
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 14, 0.04, 5, false), wireMat));
  }

  // === 6. High-Altitude Soft Cloud Cards ===
  const cloudCoords = [
    [-48, 38, -72, 30, 12],
    [-8, 44, -84, 38, 14],
    [40, 39, -76, 34, 13],
    [66, 36, -38, 28, 11],
    [-68, 35, -24, 26, 10],
  ];
  for (const [x, y, z, w, h] of cloudCoords) {
    const m = new THREE.MeshBasicMaterial({ map: cloudTexture, transparent: true, opacity: 0.55, depthWrite: false });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    card.position.set(x, y, z);
    card.userData = { baseX: x };
    group.add(card);
    clouds.push(card);
  }

  return {
    group,
    update(dt, timeSec, dayPhase, nightFactor) {
      for (const r of windRotors) r.rotation.z -= dt * 0.48;
      for (const c of clouds) {
        c.position.x = c.userData.baseX + Math.sin(timeSec * 0.03) * 4.5;
        c.material.opacity = 0.14 + dayPhase * 0.44;
      }
      const blink = Math.sin(timeSec * 3.8) > 0.35 ? 1.85 : 0.25;
      for (const b of beacons) {
        b.color.setRGB(blink, 0.14, 0.14);
      }
      // Subtle skyline glow intensifies dramatically at Dusk / Cyber-Dusk / Night
      const neonBoost = 0.35 + nightFactor * 1.15;
      neonMat.color.setScalar(neonBoost);
    },
  };
}
