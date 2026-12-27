import * as THREE from 'three';

function makeSignTex(drawFn, w = 128, h = 128) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Animated wildlife & rich analog neighbourhood micro-details:
 * - 7 circling birds with flapping wings
 * - Walking neighbourhood cat on sidewalk + tail-wagging dog by House 1
 * - 5 fluttering daytime butterflies near flowerbeds
 * - Smart bus shelter, park bench, red fire hydrant, manhole covers, bollards,
 *   trash bin, Tempo-30 & EV parking signs, parked bicycle
 * - InstancedMesh picket fences (1 draw call)
 * - Warm glowing pergola & café string lights (bloom softly at dusk!)
 * - Physical analog needle clock inside Substation & spinning Ferraris disc in H1
 */
export function buildWildlifeAndDetails(root) {
  const group = new THREE.Group();
  root.add(group);

  const birds = [];
  const butterflies = [];
  const stringBulbMats = [];

  // === 1. Circling Bird Flock (7 birds with articulated flapping wings) ===
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const wingGeo = new THREE.BoxGeometry(0.46, 0.03, 0.18);
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6).rotateX(Math.PI / 2), birdMat);
    b.add(body);
    const lWing = new THREE.Mesh(wingGeo, birdMat);
    lWing.position.set(-0.22, 0.02, 0);
    b.add(lWing);
    const rWing = new THREE.Mesh(wingGeo, birdMat);
    rWing.position.set(0.22, 0.02, 0);
    b.add(rWing);
    group.add(b);
    birds.push({ group: b, lWing, rWing, phase: i * 0.9, radius: 14 + (i % 3) * 5, height: 14 + (i % 4) * 2.2, speed: 0.34 + (i % 3) * 0.06 });
  }

  // === 2. Walking Neighbourhood Cat on South Sidewalk ===
  const cat = new THREE.Group();
  const catMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
  const catBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.48), catMat);
  catBody.position.y = 0.24;
  cat.add(catBody);
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), catMat);
  catHead.position.set(0, 0.34, 0.26);
  cat.add(catHead);
  for (const ex of [-0.055, 0.055]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 4), catMat);
    ear.position.set(ex, 0.44, 0.26);
    cat.add(ear);
  }
  const catTail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.34, 6), catMat);
  catTail.position.set(0, 0.36, -0.28);
  catTail.rotation.x = -0.55;
  cat.add(catTail);
  cat.position.set(2, 0.16, 4.15);
  group.add(cat);

  // === 3. Golden Dog by House 1 Terrace ===
  const dog = new THREE.Group();
  const dogMat = new THREE.MeshStandardMaterial({ color: 0xc28f4e, roughness: 0.88 });
  const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.72), dogMat);
  dBody.position.y = 0.38;
  dBody.castShadow = true;
  dog.add(dBody);
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), dogMat);
  dHead.position.set(0, 0.56, 0.38);
  dog.add(dHead);
  const dTail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.36, 6), dogMat);
  dTail.position.set(0, 0.52, -0.4);
  dTail.rotation.x = -0.8;
  dog.add(dTail);
  dog.position.set(-12.6, 0.0, -5.8);
  dog.rotation.y = 0.6;
  group.add(dog);

  // === 4. Fluttering Daytime Butterflies near Flowerbeds ===
  const bfColors = [0xfacc15, 0xf472b6, 0x38bdf8, 0xfb923c, 0xe879f9];
  const bfAnchors = [[-17.2, -5.3], [-14.0, 5.2], [-3.8, -5.3], [0.6, -5.3], [-18.2, 5.2]];
  bfAnchors.forEach(([ax, az], idx) => {
    const bf = new THREE.Group();
    const wMat = new THREE.MeshBasicMaterial({ color: bfColors[idx], side: THREE.DoubleSide });
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.09), wMat);
    l.position.x = -0.06;
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.09), wMat);
    r.position.x = 0.06;
    bf.add(l, r);
    bf.position.set(ax, 1.05, az);
    group.add(bf);
    butterflies.push({ group: bf, l, r, ax, az, phase: idx * 1.4 });
  });

  // === 5. Smart Bus Shelter & Bench on South Sidewalk ===
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.32 });
  const shelter = new THREE.Group();
  shelter.position.set(5.2, 0.16, 4.45);
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 1.55), metalMat);
  sRoof.position.y = 2.45;
  sRoof.castShadow = true;
  shelter.add(sRoof);
  const sGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.25, 0.06),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.36, roughness: 0.08, clearcoat: 1.0 })
  );
  sGlass.position.set(0, 1.2, 0.62);
  shelter.add(sGlass);
  for (const px of [-1.75, 1.75]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.45, 8), metalMat);
    post.position.set(px, 1.22, 0.6);
    shelter.add(post);
  }
  const sBench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.44), new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.75 }));
  sBench.position.set(0, 0.48, 0.25);
  shelter.add(sBench);
  const timetable = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.0, 1.35), toneMapped: false })
  );
  timetable.position.set(1.25, 1.65, 0.56);
  shelter.add(timetable);
  group.add(shelter);

  // Park bench, red hydrant, manhole covers, trash bin & bollards
  const hydrant = new THREE.Group();
  hydrant.position.set(-10.5, 0.16, 3.6);
  const hMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.3, roughness: 0.4 });
  const hBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.78, 12), hMat);
  hBody.position.y = 0.39;
  hBody.castShadow = true;
  hydrant.add(hBody);
  const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), hMat);
  hCap.position.y = 0.78;
  hydrant.add(hCap);
  group.add(hydrant);

  for (const mx of [-14, 0, 14]) {
    const cover = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.02, 16),
      new THREE.MeshStandardMaterial({ color: 0x3f4754, metalness: 0.75, roughness: 0.45 })
    );
    cover.position.set(mx, 0.115, 1.25);
    group.add(cover);
  }

  for (const bx of [-21.5, -18.5, 18.0, 23.0]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.78, 10), metalMat);
    bol.position.set(bx, 0.52, -3.35);
    group.add(bol);
  }

  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.78, 12), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 }));
  bin.position.set(3.0, 0.55, 4.3);
  group.add(bin);

  // German Road Signs: Tempo 30 + Blue EV Charging Sign
  const addRoadSign = (x, z, drawFn, round = true) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0.16, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.35, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 }));
    pole.position.y = 1.18;
    sg.add(pole);
    const tex = makeSignTex(drawFn);
    const geo = round ? new THREE.CircleGeometry(0.36, 20) : new THREE.PlaneGeometry(0.62, 0.62);
    const plate = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    plate.position.set(0, 2.32, 0.05);
    sg.add(plate);
    group.add(sg);
  };
  addRoadSign(-22.5, 3.65, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 58, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 14; ctx.stroke();
    ctx.fillStyle = '#111827'; ctx.font = 'bold 54px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('30', w / 2, h / 2 + 3);
  }, true);
  addRoadSign(17.2, -3.55, (ctx, w, h) => {
    ctx.fillStyle = '#0284c7'; ctx.fillRect(4, 4, w - 8, h - 8);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 62px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('P⚡', w / 2, h / 2 + 2);
  }, false);

  // Parked Bicycle near House 5 Carport
  const bike = new THREE.Group();
  bike.position.set(9.0, 0.16, -6.2);
  const wheelGeo = new THREE.TorusGeometry(0.32, 0.035, 8, 16);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const fw = new THREE.Mesh(wheelGeo, wMat); fw.position.set(0.5, 0.34, 0);
  const rw = new THREE.Mesh(wheelGeo, wMat); rw.position.set(-0.5, 0.34, 0);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.05), new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.6 }));
  frame.position.set(0, 0.56, 0); frame.rotation.z = 0.12;
  bike.add(fw, rw, frame);
  group.add(bike);

  // === 6. InstancedMesh Picket Fences (1 draw call!) ===
  const picketGeo = new THREE.BoxGeometry(0.08, 0.82, 0.04);
  const picketMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 });
  const fenceX = [];
  for (let x = -19.5; x <= -13.0; x += 0.32) fenceX.push([x, -5.35]);
  for (let x = -5.2; x <= 1.8; x += 0.32) if (Math.abs(x + 1.8) > 1.2) fenceX.push([x, -5.35]);
  for (let x = 8.8; x <= 15.2; x += 0.32) fenceX.push([x, -5.35]);
  const fences = new THREE.InstancedMesh(picketGeo, picketMat, fenceX.length);
  const dummy = new THREE.Object3D();
  fenceX.forEach(([fx, fz], i) => {
    dummy.position.set(fx, 0.42, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    fences.setMatrixAt(i, dummy.matrix);
  });
  fences.instanceMatrix.needsUpdate = true;
  group.add(fences);

  // === 7. Warm String Lights over H1 Pergola & H6 Café ===
  const addStringLights = (xStart, xEnd, y, z, count = 8) => {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const bx = xStart + (xEnd - xStart) * t;
      const by = y - Math.sin(t * Math.PI) * 0.22;
      const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.05, 0.55), toneMapped: false });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), bm);
      bulb.position.set(bx, by, z);
      group.add(bulb);
      stringBulbMats.push(bm);
    }
  };
  addStringLights(-17.8, -14.6, 3.02, -4.55, 7);
  addStringLights(8.6, 15.8, 2.38, 4.95, 9);

  // === 8. Physical Analog 3D Needle Gauge inside Substation ===
  const analogDial = new THREE.Group();
  analogDial.position.set(-23.45, 2.25, -7.02);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.22 }));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  face.position.z = -0.01;
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.02), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
  needle.position.set(0, 0.08, 0.01);
  const needlePivot = new THREE.Group();
  needlePivot.add(needle);
  analogDial.add(rim, face, needlePivot);
  group.add(analogDial);

  return {
    group,
    update(dt, timeSec, dayPhase, nightFactor, trafoLoadPct = 40) {
      // Circling birds with flapping wings
      for (const b of birds) {
        const a = timeSec * b.speed + b.phase;
        const x = Math.cos(a) * b.radius;
        const z = Math.sin(a * 0.85) * (b.radius * 0.65);
        b.group.position.set(x, b.height + Math.sin(a * 2.1) * 0.8, z);
        b.group.rotation.y = Math.atan2(-Math.sin(a) * b.radius, Math.cos(a * 0.85) * b.radius * 0.65);
        const flap = Math.sin(timeSec * 9.5 + b.phase) * 0.55;
        b.lWing.rotation.z = flap;
        b.rWing.rotation.z = -flap;
      }

      // Cat walking gently back and forth along sidewalk
      const catPos = Math.sin(timeSec * 0.28) * 6.5;
      cat.position.x = catPos;
      cat.rotation.y = Math.cos(timeSec * 0.28) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      catTail.rotation.z = Math.sin(timeSec * 3.8) * 0.35;

      // Dog tail wagging happily
      dTail.rotation.z = Math.sin(timeSec * 8.5) * 0.45;

      // Butterflies only active in daytime
      const showBf = dayPhase > 0.22;
      for (const bf of butterflies) {
        bf.group.visible = showBf;
        if (!showBf) continue;
        bf.group.position.x = bf.ax + Math.sin(timeSec * 1.3 + bf.phase) * 0.7;
        bf.group.position.y = 1.0 + Math.sin(timeSec * 2.8 + bf.phase) * 0.28;
        bf.group.position.z = bf.az + Math.cos(timeSec * 1.1 + bf.phase) * 0.5;
        const fl = Math.sin(timeSec * 22 + bf.phase) * 0.75;
        bf.l.rotation.y = fl;
        bf.r.rotation.y = -fl;
      }

      // String lights glow warmly at dusk/night
      const bulbGlow = 0.25 + nightFactor * 1.45;
      for (const bm of stringBulbMats) {
        bm.color.setRGB(bulbGlow * 1.25, bulbGlow * 0.9, bulbGlow * 0.42);
      }

      // Physical 3D analog needle inside substation responds smoothly to load
      const targetAngle = 1.2 - Math.min(1.2, trafoLoadPct / 100) * 2.4;
      needlePivot.rotation.z += (targetAngle - needlePivot.rotation.z) * Math.min(1, dt * 4);
    },
  };
}
