import * as THREE from 'three';

function makeBadgeTexture(text, bg = '#0f172a', fg = '#e2e8f0', w = 256, h = 60, fontSize = 26) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(56,189,248,0.8)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.fillStyle = fg;
  ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildGabledRoof({ w, d, wallH, ridgeH, overhang = 0.46, roofMat, gableMat, trimMat }) {
  const roofGroup = new THREE.Group();
  const halfW = w / 2;
  const halfD = d / 2;
  const ovD = halfD + overhang;
  const ovW = halfW + overhang;

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfD, 0);
  gableShape.lineTo(halfD, 0);
  gableShape.lineTo(0, ridgeH);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: w, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  const gableMesh = new THREE.Mesh(gableGeo, gableMat);
  gableMesh.position.set(-halfW, wallH, 0);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  roofGroup.add(gableMesh);

  const slopeLen = Math.hypot(ovD, ridgeH);
  const slopeAngle = Math.atan2(ridgeH, ovD);
  const slabGeo = new THREE.BoxGeometry(ovW * 2, 0.16, slopeLen + 0.14);

  const frontSlope = new THREE.Mesh(slabGeo, roofMat);
  frontSlope.position.set(0, wallH + ridgeH * 0.5 + 0.04, ovD * 0.5);
  frontSlope.rotation.x = slopeAngle;
  frontSlope.castShadow = true;
  frontSlope.receiveShadow = true;
  roofGroup.add(frontSlope);

  const backSlope = new THREE.Mesh(slabGeo, roofMat);
  backSlope.position.set(0, wallH + ridgeH * 0.5 + 0.04, -ovD * 0.5);
  backSlope.rotation.x = -slopeAngle;
  backSlope.castShadow = true;
  backSlope.receiveShadow = true;
  roofGroup.add(backSlope);

  // Exposed wooden rafter tails (Sparrenköpfe) under roof eaves
  const rafterMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.85 });
  const rCount = Math.max(5, Math.round(w / 0.88));
  for (let i = 0; i <= rCount; i++) {
    const rx = -halfW - 0.15 + (i / rCount) * (w + 0.3);
    for (const s of [-1, 1]) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.42), rafterMat);
      rafter.position.set(rx, wallH - 0.04, s * (halfD + 0.22));
      roofGroup.add(rafter);
    }
  }

  // Fascia trim boards (Ortgangbretter) & ridge cap
  const ridgeCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, ovW * 2 + 0.06, 10).rotateZ(Math.PI / 2),
    trimMat
  );
  ridgeCap.position.set(0, wallH + ridgeH + 0.13, 0);
  roofGroup.add(ridgeCap);

  // Snow guard rail & zinc gutters/downspouts
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.78, roughness: 0.28 });
  for (const s of [-1, 1]) {
    const gutter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, ovW * 2, 10).rotateZ(Math.PI / 2),
      metalMat
    );
    gutter.position.set(0, wallH - 0.02, s * ovD);
    roofGroup.add(gutter);

    const snowGuard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, ovW * 1.82, 6).rotateZ(Math.PI / 2),
      metalMat
    );
    snowGuard.position.set(0, wallH + 0.34, s * (ovD - 0.48));
    roofGroup.add(snowGuard);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, wallH, 8), metalMat);
    pipe.position.set(halfW - 0.18, wallH / 2, s * (halfD + 0.09));
    roofGroup.add(pipe);
  }

  return { roofGroup, slopeAngle };
}

function buildChimney(x, yBase, z, height = 1.65, mat = null) {
  const g = new THREE.Group();
  const cMat = mat || new THREE.MeshStandardMaterial({ color: 0x7c4438, roughness: 0.85 });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.66, height, 0.66), cMat);
  shaft.position.y = height / 2;
  shaft.castShadow = true;
  g.add(shaft);
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.12, 0.82),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.5 })
  );
  cap.position.y = height + 0.06;
  g.add(cap);
  const flue = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.28, 10),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 })
  );
  flue.position.y = height + 0.22;
  g.add(flue);
  g.position.set(x, yBase, z);
  return g;
}

/**
 * Architectural recessed window with shutter box, stone sill, dark aluminum mullions
 * and MeshPhysicalMaterial clearcoat glass (reflects sky & glows subtly with HDR bloom at night).
 */
function addWindow(parent, { x, y, z, w, h, rotY = 0, texLib, cols = 2, rows = 1, glassMats, sillColor = 0x3b4250 }) {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = rotY;

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x222832, roughness: 0.4, metalness: 0.42 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.14), frameMat);
  frame.position.z = 0.02;
  frame.castShadow = true;
  wg.add(frame);

  // Subtle roller shutter box (Rollladenkasten) above window
  const shutterBox = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.22, 0.14, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.55, metalness: 0.25 })
  );
  shutterBox.position.set(0, h / 2 + 0.12, 0.05);
  wg.add(shutterBox);

  const dayTex = texLib.getWindow(cols, rows, false);
  const nightTex = texLib.getWindow(cols, rows, true);
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: dayTex,
    roughness: 0.09,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.9,
    emissive: new THREE.Color(0xfbbf24),
    emissiveMap: nightTex,
    emissiveIntensity: 0.0,
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
  glass.position.z = 0.098;
  wg.add(glass);

  // Crisp 3D mullion divider bars
  for (let i = 1; i < cols; i++) {
    const mx = -w / 2 + (w / cols) * i;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.04), frameMat);
    bar.position.set(mx, 0, 0.105);
    wg.add(bar);
  }
  for (let j = 1; j < rows; j++) {
    const my = -h / 2 + (h / rows) * j;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.04), frameMat);
    bar.position.set(0, my, 0.105);
    wg.add(bar);
  }

  // Projecting stone sill
  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.28, 0.09, 0.26),
    new THREE.MeshStandardMaterial({ color: sillColor, roughness: 0.72 })
  );
  sill.position.set(0, -h / 2 - 0.06, 0.08);
  wg.add(sill);

  parent.add(wg);
  glassMats.push(glassMat);
  return wg;
}

function addFrontDoor(parent, { x, y = 0, z, rotY = 0, doorColor = 0x4b5563, canopy = true, porchLights }) {
  const dg = new THREE.Group();
  dg.position.set(x, y, z);
  dg.rotation.y = rotY;

  const step = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.16, 0.96),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.84 })
  );
  step.position.set(0, 0.08, 0.44);
  step.receiveShadow = true;
  dg.add(step);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 2.26, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.45, metalness: 0.35 })
  );
  frame.position.set(0, 1.18, 0.02);
  dg.add(frame);

  const leaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 2.1, 0.08),
    new THREE.MeshPhysicalMaterial({ color: doorColor, roughness: 0.34, metalness: 0.18, clearcoat: 0.4 })
  );
  leaf.position.set(0, 1.15, 0.07);
  dg.add(leaf);

  const slit = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 1.32),
    new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, metalness: 0.25, roughness: 0.08, clearcoat: 1.0 })
  );
  slit.position.set(-0.22, 1.22, 0.12);
  dg.add(slit);

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.64, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 })
  );
  handle.position.set(0.34, 1.15, 0.14);
  dg.add(handle);

  // Stainless mailbox next to entry
  const mailbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.36, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.28 })
  );
  mailbox.position.set(-0.82, 1.32, 0.09);
  dg.add(mailbox);

  if (canopy) {
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.09, 1.12),
      new THREE.MeshStandardMaterial({ color: 0x262f3b, metalness: 0.62, roughness: 0.3 })
    );
    roof.position.set(0, 2.52, 0.52);
    roof.castShadow = true;
    dg.add(roof);

    const lightMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.3,
    });
    const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.12), lightMat);
    sconce.position.set(0.76, 1.88, 0.09);
    dg.add(sconce);
    if (porchLights) porchLights.push(lightMat);
  }

  parent.add(dg);
}

function addHedgeAndFlowers(parent, x, z, len = 2.4, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const hedge = new THREE.Mesh(
    new THREE.BoxGeometry(len, 0.74, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x2c5c2f, roughness: 0.92 })
  );
  hedge.position.y = 0.37;
  hedge.castShadow = true;
  hedge.receiveShadow = true;
  g.add(hedge);

  // Small terracotta planters at ends
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9a4a33, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b7d3e, roughness: 0.9 });
  const flowerColors = [0xf472b6, 0xfbbf24, 0xf87171];
  for (let i = 0; i < 3; i++) {
    const fx = -len * 0.32 + i * (len * 0.32);
    const blossom = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 6, 6),
      new THREE.MeshBasicMaterial({ color: flowerColors[i % flowerColors.length] })
    );
    blossom.position.set(fx, 0.78, 0.06);
    g.add(blossom);
  }
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.34, 8), potMat);
  pot.position.set(len / 2 + 0.32, 0.17, 0);
  g.add(pot);
  const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), leafMat);
  bush.position.set(len / 2 + 0.32, 0.44, 0);
  g.add(bush);
  parent.add(g);
}

function addPlinth(parent, w, d, h = 0.48, color = 0x4b5563) {
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.14, h, d + 0.14),
    new THREE.MeshStandardMaterial({ color, roughness: 0.88 })
  );
  plinth.position.y = h / 2;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  parent.add(plinth);
}

function createPvArray({ count = 5, width = 0.96, depth = 1.58, texLib }) {
  const group = new THREE.Group();
  const solarTex = texLib.getSolarPanel();
  const panelMat = new THREE.MeshPhysicalMaterial({
    map: solarTex,
    roughness: 0.14,
    metalness: 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const backMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.55 });
  const mats = [backMat, backMat, panelMat, backMat, backMat, backMat];
  const geo = new THREE.BoxGeometry(width, 0.055, depth);
  const gap = width + 0.12;
  const totalW = (count - 1) * gap + width;
  const startX = -((count - 1) * gap) / 2;

  // Aluminum mounting rails beneath solar panels
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.28 });
  for (const rz of [-depth * 0.28, depth * 0.28]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.12, 0.04, 0.05), railMat);
    rail.position.set(0, -0.05, rz);
    group.add(rail);
  }

  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(geo, mats);
    p.position.x = startX + i * gap;
    p.castShadow = true;
    group.add(p);
  }
  return group;
}

function addPatioFurniture(parent, x, y, z) {
  const fg = new THREE.Group();
  fg.position.set(x, y, z);
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xa06e3f, roughness: 0.7 });
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), woodMat);
  tableTop.position.y = 0.74;
  tableTop.castShadow = true;
  fg.add(tableTop);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.74, 8), metalMat);
  leg.position.y = 0.37;
  fg.add(leg);
  for (const sx of [-0.62, 0.62]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), woodMat);
    seat.position.set(sx, 0.46, 0);
    fg.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.42), metalMat);
    back.position.set(sx + Math.sign(sx) * 0.19, 0.68, 0);
    fg.add(back);
  }
  parent.add(fg);
}

/**
 * Builds one of 6 high-detail, 2026-grade German residential/mixed-use buildings.
 */
export function buildArchitecturalHouse({ cfg, texLib, carFactory, interactables, teleportMeshes, fans, glassMats, porchLights }) {
  const group = new THREE.Group();
  group.position.set(cfg.x, 0, cfg.z);

  const frontZ = -cfg.side * (cfg.d / 2);
  const backZ = cfg.side * (cfg.d / 2);
  const frontRot = cfg.side > 0 ? Math.PI : 0;
  const backRot = cfg.side > 0 ? 0 : Math.PI;

  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.5, metalness: 0.4 });
  const woodTex = texLib.getWoodCladding(0xa06e3f, 1.5, 2);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.04, roughness: 0.72 });

  // Interlocking paver driveway & entrance walkway
  const pave = texLib.getPaving(3, 2);
  const paveMat = new THREE.MeshStandardMaterial({ map: pave.map, bumpMap: pave.bumpMap, bumpScale: 0.03, roughness: 0.88 });
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, cfg.d + 2.5), paveMat);
  driveway.position.set(-cfg.w / 2 - 1.9, 0.03, -cfg.side * 0.4);
  driveway.receiveShadow = true;
  group.add(driveway);

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 2.9), paveMat);
  walkway.position.set(0, 0.03, frontZ - cfg.side * 1.45);
  walkway.receiveShadow = true;
  group.add(walkway);

  let pvGroup = createPvArray({ count: 5, width: 0.96, depth: 1.58, texLib });
  let wallH = cfg.h;

  if (cfg.id === 'house_1') {
    // === HOUSE 1: Modern Eco Showhome (EFH, WALK-IN!) ===
    const plaster = texLib.getPlaster(0xf4f1eb, 10, 2, 2);
    const wallMat = new THREE.MeshStandardMaterial({ map: plaster.map, bumpMap: plaster.bumpMap, bumpScale: 0.03, roughnessMap: plaster.roughnessMap, roughness: 0.92 });
    const anthRoof = texLib.getRoofTiles(0x2f3643, 5, 3.5);
    const roofMat = new THREE.MeshStandardMaterial({ map: anthRoof.map, bumpMap: anthRoof.bumpMap, bumpScale: 0.07, roughnessMap: anthRoof.roughnessMap, roughness: 0.78 });

    wallH = 4.6;
    const w = cfg.w;
    const d = cfg.d;

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.16, d),
      new THREE.MeshStandardMaterial({ map: texLib.getFloorParquet(), roughness: 0.48 })
    );
    floor.position.y = 0.08;
    floor.receiveShadow = true;
    group.add(floor);
    teleportMeshes.push(floor);

    // Warm interior light for walk-in showcase
    const indoorLight = new THREE.PointLight(0xffe7b8, 0.78, 9, 1.8);
    indoorLight.position.set(0, 3.2, -0.3);
    group.add(indoorLight);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.24), wallMat);
    backWall.position.set(0, wallH / 2, -d / 2 + 0.12);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    group.add(backWall);

    const lWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, d), wallMat);
    lWall.position.set(-w / 2 + 0.12, wallH / 2, 0);
    lWall.castShadow = true;
    group.add(lWall);

    const rWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, d), wallMat);
    rWall.position.set(w / 2 - 0.12, wallH / 2, 0);
    rWall.castShadow = true;
    group.add(rWall);

    const fLeft = new THREE.Mesh(new THREE.BoxGeometry(1.9, wallH, 0.24), wallMat);
    fLeft.position.set(-w / 2 + 0.95, wallH / 2, d / 2 - 0.12);
    fLeft.castShadow = true;
    group.add(fLeft);

    const fRight = new THREE.Mesh(new THREE.BoxGeometry(1.9, wallH, 0.24), woodMat);
    fRight.position.set(w / 2 - 0.95, wallH / 2, d / 2 - 0.12);
    fRight.castShadow = true;
    group.add(fRight);

    const fTop = new THREE.Mesh(new THREE.BoxGeometry(w, 1.55, 0.24), wallMat);
    fTop.position.set(0, wallH - 0.775, d / 2 - 0.12);
    fTop.castShadow = true;
    group.add(fTop);

    // Timber pergola canopy & terrace deck with patio furniture
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.35), woodMat);
    canopy.position.set(0, 3.15, d / 2 + 0.56);
    canopy.castShadow = true;
    group.add(canopy);
    for (const sx of [-1.62, 1.62]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.15, 0.12), darkTrimMat);
      col.position.set(sx, 1.57, d / 2 + 1.05);
      group.add(col);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.08, 1.8), woodMat);
    deck.position.set(0, 0.04, d / 2 + 0.9);
    deck.receiveShadow = true;
    group.add(deck);
    addPatioFurniture(group, 2.2, 0.08, d / 2 + 1.15);

    addWindow(group, { x: -w / 2 + 0.95, y: 3.7, z: d / 2, w: 1.1, h: 0.95, texLib, cols: 2, glassMats });
    addWindow(group, { x: w / 2 - 0.95, y: 3.7, z: d / 2, w: 1.1, h: 0.95, texLib, cols: 2, glassMats });
    addWindow(group, { x: 0, y: 3.7, z: d / 2, w: 1.9, h: 0.95, texLib, cols: 3, glassMats });
    addWindow(group, { x: w / 2 + 0.01, y: 2.2, z: 0.6, w: 1.8, h: 1.4, rotY: Math.PI / 2, texLib, cols: 2, glassMats });
    addWindow(group, { x: -w / 2 - 0.01, y: 2.2, z: 0.6, w: 1.8, h: 1.4, rotY: -Math.PI / 2, texLib, cols: 2, glassMats });

    // Interior: Battery Storage Tower + Smart Meter HAK + Buffer Tank with crisp contrast
    const batGroup = new THREE.Group();
    batGroup.position.set(-1.95, 0.16, -d / 2 + 0.64);
    const batBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.88, 0.42),
      new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.4, clearcoat: 0.8 })
    );
    batBody.position.y = 0.94;
    batGroup.add(batBody);
    const batFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 1.62, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 })
    );
    batFace.position.set(0, 0.96, 0.22);
    batGroup.add(batFace);
    const batLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 1.24, 0.03),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.18, 0.95, 1.45), toneMapped: false })
    );
    batLed.position.set(0.32, 1.0, 0.245);
    batGroup.add(batLed);
    group.add(batGroup);
    group.userData.indoorBattery = batGroup;

    const hak = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 1.56, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.45 })
    );
    hak.position.set(0.05, 1.45, -d / 2 + 0.44);
    group.add(hak);
    const hakDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 1.4, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4 })
    );
    hakDoor.position.set(0.05, 1.45, -d / 2 + 0.62);
    group.add(hakDoor);
    const meterScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.3),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.08, 1.15, 0.65), toneMapped: false })
    );
    meterScreen.position.set(0.05, 1.68, -d / 2 + 0.648);
    group.add(meterScreen);

    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.88, 22),
      new THREE.MeshPhysicalMaterial({ color: 0x64748b, metalness: 0.58, roughness: 0.28, clearcoat: 0.5 })
    );
    tank.position.set(1.95, 1.1, -d / 2 + 0.85);
    group.add(tank);
    const tankGauge = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 14),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    tankGauge.position.set(1.95, 1.48, -d / 2 + 1.28);
    group.add(tankGauge);
    const redPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.72, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    redPipe.position.set(2.48, 1.12, -d / 2 + 0.72);
    group.add(redPipe);
    const bluePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.72, 8), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
    bluePipe.position.set(2.62, 1.12, -d / 2 + 0.72);
    group.add(bluePipe);

    const indoorSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 0.52),
      new THREE.MeshBasicMaterial({ map: makeBadgeTexture('ENERGIETECHNIK · SPEICHER & HAK', '#0f172a', '#38bdf8', 560, 82, 22) })
    );
    indoorSign.position.set(0, 3.04, -d / 2 + 0.28);
    group.add(indoorSign);

    const { roofGroup, slopeAngle } = buildGabledRoof({
      w, d, wallH, ridgeH: 2.05, overhang: 0.48, roofMat, gableMat: wallMat, trimMat: darkTrimMat,
    });
    group.add(roofGroup);
    group.add(buildChimney(2.05, wallH + 1.0, -1.1, 1.55, new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })));

    pvGroup.position.set(0, wallH + 1.32, 1.62);
    pvGroup.rotation.x = slopeAngle;
    group.add(pvGroup);

    addHedgeAndFlowers(group, -2.05, d / 2 + 1.55, 2.1);

  } else if (cfg.id === 'house_2') {
    // === HOUSE 2: 3-Storey Modern Apartment Building (MFH) ===
    const plaster = texLib.getPlaster(0xe8e0d3, 10, 3, 3);
    const wallMat = new THREE.MeshStandardMaterial({ map: plaster.map, bumpMap: plaster.bumpMap, bumpScale: 0.028, roughnessMap: plaster.roughnessMap, roughness: 0.9 });
    wallH = 8.4;
    const w = cfg.w;
    const d = cfg.d;

    addPlinth(group, w, d, 0.62, 0x475569);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
    body.position.y = wallH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    for (const fy of [2.95, 5.7, wallH - 0.05]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.18, d + 0.2), darkTrimMat);
      band.position.y = fy;
      group.add(band);
    }

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.42, d + 0.26), darkTrimMat);
    parapet.position.y = wallH + 0.21;
    group.add(parapet);
    const gravel = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.1, d - 0.1).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.98 })
    );
    gravel.position.y = wallH + 0.28;
    group.add(gravel);

    addFrontDoor(group, { x: 0, z: frontZ, rotY: frontRot, doorColor: 0x334155, canopy: true, porchLights });
    const glassBalMat = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.42,
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1.0,
    });
    for (const fy of [3.05, 5.8]) {
      for (const bx of [-2.45, 2.45]) {
        const bal = new THREE.Group();
        bal.position.set(bx, fy, frontZ - cfg.side * 0.68);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.35), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 }));
        slab.castShadow = true;
        bal.add(slab);
        const railF = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 0.06), glassBalMat);
        railF.position.set(0, 0.52, -cfg.side * 0.64);
        bal.add(railF);
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.06, 0.1), darkTrimMat);
        topBar.position.set(0, 1.0, -cfg.side * 0.64);
        bal.add(topBar);
        // Balcony planter box
        const planter = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: 0x3f6e3d, roughness: 0.9 }));
        planter.position.set(0, 0.18, -cfg.side * 0.45);
        bal.add(planter);
        group.add(bal);
      }
      addWindow(group, { x: 0, y: fy + 1.15, z: frontZ, w: 1.35, h: 1.9, rotY: frontRot, texLib, cols: 2, rows: 2, glassMats });
    }

    for (const fy of [1.55, 4.35, 7.05]) {
      for (const wx of [-2.5, 2.5]) {
        addWindow(group, { x: wx, y: fy, z: frontZ, w: 1.75, h: 1.45, rotY: frontRot, texLib, cols: 2, glassMats });
        addWindow(group, { x: wx, y: fy, z: backZ, w: 1.65, h: 1.35, rotY: backRot, texLib, cols: 2, glassMats });
      }
      for (const sx of [-1, 1]) {
        addWindow(group, { x: sx * (w / 2 + 0.01), y: fy, z: 0.0, w: 1.5, h: 1.35, rotY: sx > 0 ? Math.PI / 2 : -Math.PI / 2, texLib, cols: 2, glassMats });
      }
    }

    pvGroup = createPvArray({ count: 6, width: 1.06, depth: 1.75, texLib });
    pvGroup.position.set(0, wallH + 0.72, 0.35);
    pvGroup.rotation.x = -0.34;
    group.add(pvGroup);

    addHedgeAndFlowers(group, -2.8, frontZ - cfg.side * 1.15, 2.2);
    addHedgeAndFlowers(group, 2.8, frontZ - cfg.side * 1.15, 2.2);

  } else if (cfg.id === 'house_3') {
    // === HOUSE 3: Classic German Semi-Detached (Doppelhaus) with Dormers ===
    const pLeft = texLib.getPlaster(0xfaf5e8, 9, 2, 2);
    const pRight = texLib.getPlaster(0xe3ddd0, 10, 2, 2);
    const matL = new THREE.MeshStandardMaterial({ map: pLeft.map, bumpMap: pLeft.bumpMap, bumpScale: 0.028, roughnessMap: pLeft.roughnessMap, roughness: 0.9 });
    const matR = new THREE.MeshStandardMaterial({ map: pRight.map, bumpMap: pRight.bumpMap, bumpScale: 0.028, roughnessMap: pRight.roughnessMap, roughness: 0.9 });
    const terraRoof = texLib.getRoofTiles(0xa44a2a, 5, 3.5);
    const roofMat = new THREE.MeshStandardMaterial({ map: terraRoof.map, bumpMap: terraRoof.bumpMap, bumpScale: 0.08, roughnessMap: terraRoof.roughnessMap, roughness: 0.75 });

    wallH = 4.9;
    const w = cfg.w;
    const d = cfg.d;

    addPlinth(group, w, d, 0.45, 0x64748b);
    const leftHalf = new THREE.Mesh(new THREE.BoxGeometry(w / 2, wallH, d), matL);
    leftHalf.position.set(-w / 4, wallH / 2, 0);
    leftHalf.castShadow = true;
    leftHalf.receiveShadow = true;
    group.add(leftHalf);

    const rightHalf = new THREE.Mesh(new THREE.BoxGeometry(w / 2, wallH, d), matR);
    rightHalf.position.set(w / 4, wallH / 2, 0);
    rightHalf.castShadow = true;
    rightHalf.receiveShadow = true;
    group.add(rightHalf);

    addFrontDoor(group, { x: -1.1, z: frontZ, rotY: frontRot, doorColor: 0x7c2d12, canopy: true, porchLights });
    addFrontDoor(group, { x: 1.1, z: frontZ, rotY: frontRot, doorColor: 0x1e3a5f, canopy: true, porchLights });

    for (const wx of [-2.4, 2.4]) {
      addWindow(group, { x: wx, y: 1.65, z: frontZ, w: 1.25, h: 1.25, rotY: frontRot, texLib, cols: 2, glassMats });
      addWindow(group, { x: wx, y: 3.65, z: frontZ, w: 1.25, h: 1.15, rotY: frontRot, texLib, cols: 2, glassMats });
    }
    for (const wx of [-1.8, 1.8]) {
      addWindow(group, { x: wx, y: 1.65, z: backZ, w: 1.4, h: 1.2, rotY: backRot, texLib, cols: 2, glassMats });
      addWindow(group, { x: wx, y: 3.65, z: backZ, w: 1.4, h: 1.1, rotY: backRot, texLib, cols: 2, glassMats });
    }

    const { roofGroup, slopeAngle } = buildGabledRoof({
      w, d, wallH, ridgeH: 2.35, overhang: 0.46, roofMat, gableMat: matL, trimMat: new THREE.MeshStandardMaterial({ color: 0x6b2f1c, roughness: 0.68 }),
    });
    group.add(roofGroup);

    // Classic dormer windows with zinc cheeks
    const zincMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.62, roughness: 0.36 });
    for (const dx of [-1.85, 1.85]) {
      const dormer = new THREE.Group();
      dormer.position.set(dx, wallH + 1.0, -cfg.side * 1.45);
      const dBody = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.18, 1.44), zincMat);
      dBody.castShadow = true;
      dormer.add(dBody);
      const dCap = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.64), darkTrimMat);
      dCap.position.y = 0.62;
      dormer.add(dCap);
      addWindow(dormer, { x: 0, y: 0.05, z: -cfg.side * 0.72, w: 0.88, h: 0.8, rotY: frontRot, texLib, cols: 2, glassMats });
      group.add(dormer);
    }

    group.add(buildChimney(0, wallH + 1.6, -0.5, 1.6));

    pvGroup.position.set(0, wallH + 1.44, cfg.side * 1.5);
    pvGroup.rotation.x = cfg.side * -slopeAngle;
    group.add(pvGroup);

    addHedgeAndFlowers(group, -2.5, frontZ - cfg.side * 1.1, 1.75);
    addHedgeAndFlowers(group, 2.5, frontZ - cfg.side * 1.1, 1.75);

  } else if (cfg.id === 'house_4') {
    // === HOUSE 4: Rhineland Clinker Brick Classic (Altbau) ===
    const brick = texLib.getBrick(0x8e4031, 0xc9c1b2, 2.6, 2.6);
    const wallMat = new THREE.MeshStandardMaterial({ map: brick.map, bumpMap: brick.bumpMap, bumpScale: 0.085, roughnessMap: brick.roughnessMap, roughness: 0.92 });
    const slate = texLib.getRoofTiles(0x28303c, 5, 3.5);
    const roofMat = new THREE.MeshStandardMaterial({ map: slate.map, bumpMap: slate.bumpMap, bumpScale: 0.07, roughnessMap: slate.roughnessMap, roughness: 0.68 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd8d0c3, roughness: 0.8 });

    wallH = 5.6;
    const w = cfg.w;
    const d = cfg.d;

    addPlinth(group, w, d, 0.62, 0x57534e);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
    body.position.y = wallH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH, 0.32), stoneMat);
        quoin.position.set(sx * (w / 2 - 0.1), wallH / 2, sz * (d / 2 - 0.1));
        group.add(quoin);
      }
    }

    addFrontDoor(group, { x: 0, z: frontZ, rotY: frontRot, doorColor: 0x3b2f2f, canopy: true, porchLights });
    for (const fy of [1.8, 4.15]) {
      for (const wx of [-2.0, 2.0]) {
        addWindow(group, { x: wx, y: fy, z: frontZ, w: 1.1, h: 1.55, rotY: frontRot, texLib, cols: 2, rows: 2, glassMats, sillColor: 0xd6cfc2 });
        addWindow(group, { x: wx, y: fy, z: backZ, w: 1.1, h: 1.45, rotY: backRot, texLib, cols: 2, rows: 2, glassMats, sillColor: 0xd6cfc2 });
      }
      if (fy > 3) {
        addWindow(group, { x: 0, y: fy, z: frontZ, w: 1.1, h: 1.55, rotY: frontRot, texLib, cols: 2, rows: 2, glassMats, sillColor: 0xd6cfc2 });
      }
      for (const sx of [-1, 1]) {
        addWindow(group, { x: sx * (w / 2 + 0.01), y: fy, z: -0.9, w: 0.95, h: 1.35, rotY: sx > 0 ? Math.PI / 2 : -Math.PI / 2, texLib, cols: 1, rows: 2, glassMats, sillColor: 0xd6cfc2 });
        addWindow(group, { x: sx * (w / 2 + 0.01), y: fy, z: 1.1, w: 0.95, h: 1.35, rotY: sx > 0 ? Math.PI / 2 : -Math.PI / 2, texLib, cols: 1, rows: 2, glassMats, sillColor: 0xd6cfc2 });
      }
    }

    const { roofGroup, slopeAngle } = buildGabledRoof({
      w, d, wallH, ridgeH: 2.55, overhang: 0.42, roofMat, gableMat: wallMat, trimMat: darkTrimMat,
    });
    group.add(roofGroup);
    group.add(buildChimney(-1.8, wallH + 1.3, 0.8, 1.9));

    // Velux roof skylight
    const skylight = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.09, 1.15),
      new THREE.MeshPhysicalMaterial({ color: 0x60a5fa, clearcoat: 1.0, roughness: 0.08, metalness: 0.3 })
    );
    skylight.position.set(1.8, wallH + 1.38, cfg.side * 1.45);
    skylight.rotation.x = cfg.side * -slopeAngle;
    group.add(skylight);

    pvGroup.position.set(0, wallH + 1.56, -cfg.side * 1.48);
    pvGroup.rotation.x = cfg.side * slopeAngle;
    group.add(pvGroup);

  } else if (cfg.id === 'house_5') {
    // === HOUSE 5: Modern Bauhaus Monopitch (Pultdach) + Timber Carport ===
    const white = texLib.getPlaster(0xf4f4f5, 7, 2, 2);
    const grey = texLib.getPlaster(0xbec5cf, 8, 2, 2);
    const wMat = new THREE.MeshStandardMaterial({ map: white.map, bumpMap: white.bumpMap, bumpScale: 0.02, roughnessMap: white.roughnessMap, roughness: 0.85 });
    const gMat = new THREE.MeshStandardMaterial({ map: grey.map, bumpMap: grey.bumpMap, bumpScale: 0.02, roughnessMap: grey.roughnessMap, roughness: 0.88 });
    const zincRoof = texLib.getRoofTiles(0x3a4351, 4, 2);
    const roofMat = new THREE.MeshStandardMaterial({ map: zincRoof.map, roughness: 0.45, metalness: 0.42 });

    wallH = 5.2;
    const w = cfg.w;
    const d = cfg.d;

    addPlinth(group, w, d, 0.36, 0x334155);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, d), gMat);
    lower.position.y = 1.4;
    lower.castShadow = true;
    lower.receiveShadow = true;
    group.add(lower);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(w - 0.15, 2.7, d + 0.3), wMat);
    upper.position.set(0, 4.15, -cfg.side * 0.2);
    upper.castShadow = true;
    upper.receiveShadow = true;
    group.add(upper);

    const slats = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.2, 0.14), woodMat);
    slats.position.set(-w / 2 + 1.0, 2.6, frontZ - cfg.side * 0.12);
    group.add(slats);

    const pultShape = new THREE.Shape();
    pultShape.moveTo(-d / 2 - 0.45, 0);
    pultShape.lineTo(d / 2 + 0.45, 0.95);
    pultShape.lineTo(d / 2 + 0.45, 1.15);
    pultShape.lineTo(-d / 2 - 0.45, 0.2);
    pultShape.closePath();
    const pultGeo = new THREE.ExtrudeGeometry(pultShape, { depth: w + 0.7, bevelEnabled: false });
    pultGeo.rotateY(Math.PI / 2);
    const pultMesh = new THREE.Mesh(pultGeo, roofMat);
    pultMesh.position.set(-(w + 0.7) / 2, 5.42, 0);
    pultMesh.castShadow = true;
    group.add(pultMesh);

    addFrontDoor(group, { x: 1.4, z: frontZ, rotY: frontRot, doorColor: 0x0f172a, canopy: true, porchLights });
    addWindow(group, { x: -0.6, y: 1.45, z: frontZ, w: 2.2, h: 1.75, rotY: frontRot, texLib, cols: 3, glassMats });
    addWindow(group, { x: 0.4, y: 4.15, z: frontZ - cfg.side * 0.35, w: 3.6, h: 1.45, rotY: frontRot, texLib, cols: 4, glassMats });
    addWindow(group, { x: 0, y: 4.15, z: backZ + cfg.side * 0.05, w: 3.2, h: 1.3, rotY: backRot, texLib, cols: 3, glassMats });

    const cpRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 4.6), woodMat);
    cpRoof.position.set(-w / 2 - 1.9, 2.55, -cfg.side * 0.3);
    cpRoof.castShadow = true;
    group.add(cpRoof);
    for (const px of [-w / 2 - 3.3, -w / 2 - 0.5]) {
      for (const pz of [-cfg.side * 2.2, cfg.side * 1.6]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 0.14), woodMat);
        post.position.set(px, 1.28, pz);
        post.castShadow = true;
        group.add(post);
      }
    }

    pvGroup.position.set(0, 6.26, 0.0);
    pvGroup.rotation.x = 0.17;
    group.add(pvGroup);

  } else {
    // === HOUSE 6: Mixed-Use Corner Building with Café Awning & Bistro Tables ===
    const ochre = texLib.getPlaster(0xd99b66, 11, 2, 2);
    const groundP = texLib.getPlaster(0xded8cc, 9, 2, 1);
    const wMat = new THREE.MeshStandardMaterial({ map: ochre.map, bumpMap: ochre.bumpMap, bumpScale: 0.035, roughnessMap: ochre.roughnessMap, roughness: 0.9 });
    const gMat = new THREE.MeshStandardMaterial({ map: groundP.map, roughness: 0.88 });
    const redRoof = texLib.getRoofTiles(0x8e3b2e, 5, 3.5);
    const roofMat = new THREE.MeshStandardMaterial({ map: redRoof.map, bumpMap: redRoof.bumpMap, bumpScale: 0.075, roughnessMap: redRoof.roughnessMap, roughness: 0.74 });

    wallH = 6.9;
    const w = cfg.w;
    const d = cfg.d;

    const gf = new THREE.Mesh(new THREE.BoxGeometry(w, 2.75, d), gMat);
    gf.position.y = 1.375;
    gf.castShadow = true;
    gf.receiveShadow = true;
    group.add(gf);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(w, wallH - 2.75, d), wMat);
    upper.position.y = 2.75 + (wallH - 2.75) / 2;
    upper.castShadow = true;
    upper.receiveShadow = true;
    group.add(upper);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.8, 0.08, 1.55),
      new THREE.MeshStandardMaterial({ map: texLib.getAwning('#b91c1c', '#f8fafc'), roughness: 0.75 })
    );
    awning.position.set(0, 2.68, frontZ - cfg.side * 0.7);
    awning.rotation.x = cfg.side * -0.35;
    awning.castShadow = true;
    group.add(awning);

    // Café bistro tables on pavement in front of storefront
    addPatioFurniture(group, -1.8, 0.03, frontZ - cfg.side * 1.45);
    addPatioFurniture(group, 1.8, 0.03, frontZ - cfg.side * 1.45);

    addWindow(group, { x: -1.8, y: 1.35, z: frontZ, w: 2.3, h: 1.85, rotY: frontRot, texLib, cols: 2, glassMats });
    addWindow(group, { x: 1.8, y: 1.35, z: frontZ, w: 2.3, h: 1.85, rotY: frontRot, texLib, cols: 2, glassMats });

    for (const fy of [3.95, 5.8]) {
      for (const wx of [-2.2, 0, 2.2]) {
        addWindow(group, { x: wx, y: fy, z: frontZ, w: 1.15, h: 1.45, rotY: frontRot, texLib, cols: 2, rows: 2, glassMats });
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.62, 0.05), darkTrimMat);
        rail.position.set(wx, fy - 0.35, frontZ - cfg.side * 0.14);
        group.add(rail);

        addWindow(group, { x: wx, y: fy, z: backZ, w: 1.15, h: 1.45, rotY: backRot, texLib, cols: 2, rows: 2, glassMats });
        const bRail = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.62, 0.05), darkTrimMat);
        bRail.position.set(wx, fy - 0.35, backZ + cfg.side * 0.14);
        group.add(bRail);
      }
      for (const sx of [-1, 1]) {
        addWindow(group, { x: sx * (w / 2 + 0.01), y: fy, z: 0, w: 1.1, h: 1.4, rotY: sx > 0 ? Math.PI / 2 : -Math.PI / 2, texLib, cols: 2, rows: 2, glassMats });
      }
    }
    addWindow(group, { x: -1.8, y: 1.45, z: backZ, w: 1.7, h: 1.35, rotY: backRot, texLib, cols: 2, glassMats });
    addWindow(group, { x: 1.8, y: 1.45, z: backZ, w: 1.7, h: 1.35, rotY: backRot, texLib, cols: 2, glassMats });

    const { roofGroup, slopeAngle } = buildGabledRoof({
      w, d, wallH, ridgeH: 2.15, overhang: 0.44, roofMat, gableMat: wMat, trimMat: darkTrimMat,
    });
    group.add(roofGroup);
    group.add(buildChimney(2.1, wallH + 1.1, 0.4, 1.55));

    pvGroup.position.set(0, wallH + 1.34, -cfg.side * 1.5);
    pvGroup.rotation.x = cfg.side * slopeAngle;
    group.add(pvGroup);
  }

  // === Heat Pump Outdoor Unit ===
  const hpGroup = new THREE.Group();
  hpGroup.position.set(cfg.w / 2 + 0.72, 0, -cfg.side * 1.4);
  const hpPad = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.72), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 }));
  hpPad.position.y = 0.05;
  hpGroup.add(hpPad);
  const hpBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.92, 0.48),
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.36, metalness: 0.25, clearcoat: 0.3 })
  );
  hpBody.position.y = 0.56;
  hpBody.castShadow = true;
  hpGroup.add(hpBody);
  const grille = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
  grille.position.set(0, 0.58, 0.245);
  hpGroup.add(grille);
  const fanBlade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.04), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.55 }));
  fanBlade.position.set(0, 0.58, 0.26);
  hpGroup.add(fanBlade);
  fans.push({ mesh: fanBlade, active: false });

  const flexRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.045, 8, 20),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.95, 1.5), toneMapped: false })
  );
  flexRing.position.set(0, 1.28, 0);
  flexRing.rotation.x = Math.PI / 2;
  flexRing.visible = false;
  hpGroup.add(flexRing);
  group.add(hpGroup);

  // === Wallbox & Curved Charging Cable ===
  const wb = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.52, 0.22),
    new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.26, metalness: 0.45, clearcoat: 0.7 })
  );
  wb.position.set(-cfg.w / 2 - 0.14, 1.35, -cfg.side * 1.35);
  group.add(wb);
  const wbLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, toneMapped: false });
  const wbLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), wbLedMat);
  wbLed.position.set(-cfg.w / 2 - 0.26, 1.48, -cfg.side * 1.35);
  group.add(wbLed);

  const carSlot = new THREE.Group();
  carSlot.position.set(-cfg.w / 2 - 1.9, 0.06, -cfg.side * 0.4);
  carSlot.rotation.y = Math.PI / 2;
  group.add(carSlot);
  const iceCar = carFactory('ice');
  const evCar = carFactory('ev');
  carSlot.add(iceCar);
  carSlot.add(evCar);

  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-cfg.w / 2 - 0.24, 1.15, -cfg.side * 1.35),
    new THREE.Vector3(-cfg.w / 2 - 1.0, 0.42, -cfg.side * 1.0),
    new THREE.Vector3(-cfg.w / 2 - 1.65, 0.72, -cfg.side * 0.55)
  );
  const chargeCable = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 16, 0.032, 8, false),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.9, 1.5), toneMapped: false })
  );
  group.add(chargeCable);

  const hNum = cfg.id.replace('house_', 'H');
  const labelText = cfg.walkIn ? `${hNum} · WALK-IN` : `${hNum} · ${cfg.type}`;
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.46),
    new THREE.MeshBasicMaterial({
      map: makeBadgeTexture(labelText, '#0f172a', '#e2e8f0', 256, 62, 24),
      side: THREE.DoubleSide,
    })
  );
  badge.position.set(0, wallH + 3.15, 0);
  group.add(badge);

  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.w + 3.8, wallH + 2.8, cfg.d + 2.0),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(-0.5, (wallH + 2.2) / 2, 0);
  hitBox.userData = { targetType: 'house', targetId: cfg.id };
  group.add(hitBox);
  interactables.push(hitBox);

  return {
    cfg,
    group,
    badge,
    pvGroup,
    hpGroup,
    fanBlade,
    flexRing,
    wbLedMat,
    iceCar,
    evCar,
    chargeCable,
  };
}
