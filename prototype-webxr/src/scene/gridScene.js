import * as THREE from 'three';

function statusColorHex(status) {
  if (status === 'critical') return 0xef4444;
  if (status === 'warning') return 0xf59e0b;
  return 0x22c55e;
}

function makeTextTexture(text, bg = '#0f172a', fg = '#f8fafc', w = 256, h = 64, fontSize = 26) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(56,189,248,0.6)';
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

/**
 * Interactive, Meta-Quest-3-optimized 3D distribution grid street scene.
 * Includes walk-in substation, walk-in House 1, PV/HP/Wallbox/EV visualizers,
 * underground ground-radar transparency mode, flow particles & multiplayer avatars.
 */
export class GridScene {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.interactables = [];
    this.teleportMeshes = [];
    this.houseObjects = new Map();
    this.lineObjects = new Map();
    this.flowParticles = [];
    this.avatarMeshes = new Map();
    this.radarEnabled = false;
    this.density = 'urban';
    this.selected = null;
    this.lamps = [];
    this.fans = [];
    this.warnBeacons = [];
    this.timeSec = 0;

    // Materials shared across street/ground so Ground Radar X-ray toggles cleanly
    this.roadMat = new THREE.MeshStandardMaterial({
      color: 0x2a313c,
      roughness: 0.92,
      transparent: true,
      opacity: 1.0,
    });
    this.sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0x6b7280,
      roughness: 0.88,
      transparent: true,
      opacity: 1.0,
    });
    this.grassMat = new THREE.MeshStandardMaterial({
      color: 0x2e5b3a,
      roughness: 0.95,
      transparent: true,
      opacity: 1.0,
    });
    this.trenchWallMat = new THREE.MeshStandardMaterial({
      color: 0x3b2f26,
      roughness: 1.0,
      transparent: true,
      opacity: 0.92,
    });

    this.houseLayoutBase = [
      { id: 'house_1', x: -16, z: -8.2, side: -1, w: 6.8, h: 4.8, d: 6.0, wall: 0xe2e8f0, roof: 0x9a3412, walkIn: true },
      { id: 'house_2', x: -16, z: 8.2, side: 1, w: 8.4, h: 7.4, d: 6.4, wall: 0xcbd5e1, roof: 0x334155, walkIn: false },
      { id: 'house_3', x: -2, z: -8.4, side: -1, w: 7.2, h: 5.0, d: 5.8, wall: 0xfde68a, roof: 0x7c2d12, walkIn: false },
      { id: 'house_4', x: -2, z: 8.4, side: 1, w: 6.6, h: 5.6, d: 5.8, wall: 0xd6d3d1, roof: 0x44403c, walkIn: false },
      { id: 'house_5', x: 12, z: -8.2, side: -1, w: 7.0, h: 5.0, d: 5.6, wall: 0xbfdbfe, roof: 0x1e3a8a, walkIn: false },
      { id: 'house_6', x: 12, z: 8.2, side: 1, w: 7.8, h: 6.2, d: 6.2, wall: 0xe5e7eb, roof: 0x475569, walkIn: false },
    ];

    this._buildSkyAndLights();
    this._buildGroundAndRoad();
    this._buildUndergroundUtilities();
    this._buildSubstationAndCabinet();
    this._buildPublicCharger();
    this._buildHouses();
    this._buildTreesAndLamps();
    this._buildSelectionRing();
  }

  _buildSkyAndLights() {
    this.hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x334155, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7e6, 1.35);
    this.sunLight.position.set(18, 28, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    const s = 34;
    this.sunLight.shadow.camera.left = -s;
    this.sunLight.shadow.camera.right = s;
    this.sunLight.shadow.camera.top = s;
    this.sunLight.shadow.camera.bottom = -s;
    this.scene.add(this.sunLight);
  }

  _buildGroundAndRoad() {
    // Subsurface floor beneath trench
    const earth = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 90),
      new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 1.0 })
    );
    earth.rotation.x = -Math.PI / 2;
    earth.position.y = -2.2;
    this.root.add(earth);

    // Main grass ground plane (turns translucent in Ground Radar mode)
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(120, 74), this.grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    this.root.add(grass);
    this.teleportMeshes.push(grass);

    // Street asphalt
    const road = new THREE.Mesh(new THREE.BoxGeometry(64, 0.12, 6.2), this.roadMat);
    road.position.set(0, 0.04, 0);
    road.receiveShadow = true;
    this.root.add(road);
    this.teleportMeshes.push(road);

    // Dashed centerline markings
    const markMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.72 });
    this.centerMarks = [];
    for (let x = -28; x <= 28; x += 4.2) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.16), markMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.11, 0);
      this.root.add(m);
      this.centerMarks.push(m);
    }

    // Sidewalks
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(64, 0.18, 2.0), this.sidewalkMat);
      sw.position.set(0, 0.09, side * 4.1);
      sw.receiveShadow = true;
      this.root.add(sw);
      this.teleportMeshes.push(sw);
    }
  }

  _buildUndergroundUtilities() {
    this.undergroundGroup = new THREE.Group();
    this.root.add(this.undergroundGroup);

    // Cable trench visual bed
    const trench = new THREE.Mesh(new THREE.BoxGeometry(52, 0.12, 3.8), this.trenchWallMat);
    trench.position.set(-1, -1.42, 0);
    this.undergroundGroup.add(trench);

    // 3 main low-voltage feeder segments: Trafo (-25) -> KVS (-8) -> Mitte (6) -> K4 (21)
    const segDefs = [
      { id: 'line_1', label: 'L1', x1: -25.0, x2: -8.0, z: -0.5 },
      { id: 'line_2', label: 'L2', x1: -8.0, x2: 6.0, z: -0.5 },
      { id: 'line_3', label: 'L3', x1: 6.0, x2: 20.5, z: -0.5 },
    ];
    for (const seg of segDefs) {
      const len = seg.x2 - seg.x1;
      const geo = new THREE.CylinderGeometry(0.14, 0.14, len, 12);
      geo.rotateZ(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x166534,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((seg.x1 + seg.x2) / 2, -0.78, seg.z);
      mesh.userData = { targetType: 'line', targetId: seg.id };
      this.undergroundGroup.add(mesh);
      this.interactables.push(mesh);

      // Animated energy flow spheres along this segment
      const segParticles = [];
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(
          new THREE.SphereGeometry(0.17, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
        );
        p.position.set(seg.x1 + (i / 4) * len, -0.78, seg.z);
        this.undergroundGroup.add(p);
        segParticles.push({ mesh: p, t: i / 4 });
        this.flowParticles.push({ mesh: p, segId: seg.id, t: i / 4, x1: seg.x1, x2: seg.x2, z: seg.z, dir: 1, speed: 0.25 });
      }
      this.lineObjects.set(seg.id, { mesh, mat, seg, particles: segParticles });
    }

    // Vertical riser from trafo to line_1
    const riserMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, emissiveIntensity: 0.4 });
    const riserTrafo = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 10), riserMat);
    riserTrafo.position.set(-25, -0.2, -0.5);
    this.undergroundGroup.add(riserTrafo);

    // Service drops (Hausanschlüsse) from main feeder to each house
    this.serviceDrops = new Map();
    for (const h of this.houseLayoutBase) {
      const zStart = -0.5;
      const zEnd = h.z - h.side * (h.d * 0.45);
      const len = Math.abs(zEnd - zStart);
      const drop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, len, 8),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x075985, emissiveIntensity: 0.35 })
      );
      drop.rotation.x = Math.PI / 2;
      drop.position.set(h.x, -0.82, (zStart + zEnd) / 2);
      this.undergroundGroup.add(drop);
      this.serviceDrops.set(h.id, drop);
    }

    // District heating pipes (supply red, return blue)
    const heatSup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 48, 10).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12, emissiveIntensity: 0.3 })
    );
    heatSup.position.set(-1, -1.02, 0.72);
    this.undergroundGroup.add(heatSup);

    const heatRet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 48, 10).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1e3a8a, emissiveIntensity: 0.3 })
    );
    heatRet.position.set(-1, -1.02, 1.05);
    this.undergroundGroup.add(heatRet);

    // Gas pipe (yellow)
    const gasPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 48, 10).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0x713f12, emissiveIntensity: 0.25 })
    );
    gasPipe.position.set(-1, -0.96, -1.25);
    this.undergroundGroup.add(gasPipe);
  }

  _buildSubstationAndCabinet() {
    // Walk-in Transformer Substation (Trafostation) at (-25, 0, -5.8)
    this.trafoGroup = new THREE.Group();
    this.trafoGroup.position.set(-25, 0, -5.6);
    this.root.add(this.trafoGroup);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.78 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 4.4), floorMat);
    floor.position.y = 0.1;
    floor.receiveShadow = true;
    this.trafoGroup.add(floor);
    this.teleportMeshes.push(floor);

    // Back, left, right walls (front open so user can clearly walk in & inspect!)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 0.22), wallMat);
    backWall.position.set(0, 1.7, -2.09);
    backWall.castShadow = true;
    this.trafoGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 4.4), wallMat);
    leftWall.position.set(-2.69, 1.7, 0);
    leftWall.castShadow = true;
    this.trafoGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 4.4), wallMat);
    rightWall.position.set(2.69, 1.7, 0);
    rightWall.castShadow = true;
    this.trafoGroup.add(rightWall);

    // Partial front framing with wide doorway
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 0.22), wallMat);
    frontL.position.set(-2.25, 1.7, 2.09);
    this.trafoGroup.add(frontL);
    const frontR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 0.22), wallMat);
    frontR.position.set(2.25, 1.7, 2.09);
    this.trafoGroup.add(frontR);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 0.22), wallMat);
    lintel.position.set(0, 3.05, 2.09);
    this.trafoGroup.add(lintel);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.26, 4.9), roofMat);
    roof.position.set(0, 3.42, 0);
    roof.castShadow = true;
    this.trafoGroup.add(roof);

    // Internal 3D transformer tank with cooling fins & HV insulators
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.65, 1.25),
      new THREE.MeshStandardMaterial({ color: 0x3b495e, metalness: 0.55, roughness: 0.4 })
    );
    tank.position.set(-0.6, 1.02, -0.45);
    tank.userData = { targetType: 'trafo', targetId: 'trafo_1' };
    this.trafoGroup.add(tank);
    this.interactables.push(tank);

    for (let i = -3; i <= 3; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 1.35, 1.48),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 })
      );
      fin.position.set(-0.6 + i * 0.23, 1.02, -0.45);
      this.trafoGroup.add(fin);
    }

    // Porcelain insulators
    for (let i = -1; i <= 1; i++) {
      const ins = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 0.55, 10),
        new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.3 })
      );
      ins.position.set(-0.6 + i * 0.48, 2.1, -0.45);
      this.trafoGroup.add(ins);
    }

    // rONT control cabinet inside substation
    const rontBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.9, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.35, roughness: 0.5 })
    );
    rontBox.position.set(1.5, 1.15, -1.1);
    rontBox.userData = { targetType: 'trafo', targetId: 'trafo_1' };
    this.trafoGroup.add(rontBox);
    this.interactables.push(rontBox);

    this.rontLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x64748b })
    );
    this.rontLed.position.set(1.5, 1.75, -0.8);
    this.trafoGroup.add(this.rontLed);

    // Signage
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 0.72),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('TRAFOSTATION · rONT', '#0f172a', '#fde047', 384, 90, 26) })
    );
    sign.position.set(0, 3.05, 2.22);
    this.trafoGroup.add(sign);

    // Status beacon on substation roof
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.85,
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.38, 12), beaconMat);
    beacon.position.set(2.2, 3.75, 1.8);
    this.trafoGroup.add(beacon);
    this.trafoBeaconMat = beaconMat;
    this.warnBeacons.push({ mat: beaconMat, status: 'ok' });

    // Clickable hitbox on entire substation
    const trafoHit = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 3.4, 4.4),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    trafoHit.position.set(0, 1.7, 0);
    trafoHit.userData = { targetType: 'trafo', targetId: 'trafo_1' };
    this.trafoGroup.add(trafoHit);
    this.interactables.push(trafoHit);

    // Cable distribution cabinet (Kabelverteilerschrank KVS) at x=-8
    const kvs = new THREE.Group();
    kvs.position.set(-8, 0, -4.3);
    const kvsBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.35, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.3, roughness: 0.55 })
    );
    kvsBody.position.y = 0.72;
    kvsBody.castShadow = true;
    kvsBody.userData = { targetType: 'line', targetId: 'line_2' };
    kvs.add(kvsBody);
    const kvsLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.28),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('KVS · K2', '#1e293b', '#38bdf8', 192, 56, 28) })
    );
    kvsLabel.position.set(0, 1.05, 0.29);
    kvs.add(kvsLabel);
    this.root.add(kvs);
    this.interactables.push(kvsBody);
  }

  _buildPublicCharger() {
    this.chargerGroup = new THREE.Group();
    this.chargerGroup.position.set(20.5, 0, -4.7);
    this.root.add(this.chargerGroup);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.12, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
    );
    pad.position.y = 0.06;
    pad.receiveShadow = true;
    this.chargerGroup.add(pad);

    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.85, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.25, roughness: 0.35 })
    );
    pillar.position.set(0, 1.0, -1.2);
    pillar.castShadow = true;
    pillar.userData = { targetType: 'charger', targetId: 'charger_pub_1' };
    this.chargerGroup.add(pillar);
    this.interactables.push(pillar);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.36),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('2×22kW', '#022c22', '#34d399', 160, 100, 30) })
    );
    screen.position.set(0, 1.38, -0.96);
    this.chargerGroup.add(screen);

    this.pubEvMeshes = [];
    for (let i = 0; i < 2; i++) {
      const ev = this._createCarMesh('ev');
      ev.position.set(i === 0 ? -1.45 : 1.45, 0.12, 0.65);
      ev.userData = { targetType: 'charger', targetId: 'charger_pub_1' };
      this.chargerGroup.add(ev);
      this.pubEvMeshes.push(ev);
    }
  }

  _createCarMesh(type = 'ice') {
    const g = new THREE.Group();
    const isEv = type === 'ev';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: isEv ? 0x06b6d4 : 0x64748b,
      metalness: 0.4,
      roughness: 0.35,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, 3.6), bodyMat);
    base.position.y = 0.52;
    base.castShadow = true;
    g.add(base);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.56, 1.9),
      new THREE.MeshStandardMaterial({ color: isEv ? 0xe0f2fe : 0x334155, roughness: 0.25 })
    );
    cabin.position.set(0, 1.06, -0.15);
    cabin.castShadow = true;
    g.add(cabin);

    const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.22, 12).rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    for (const [wx, wz] of [[-0.86, 1.1], [0.86, 1.1], [-0.86, -1.1], [0.86, -1.1]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.3, wz);
      g.add(w);
    }

    if (isEv) {
      // Glowing green EV plate badge
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.16, 0.05),
        new THREE.MeshBasicMaterial({ color: 0x22c55e })
      );
      badge.position.set(0, 0.46, 1.82);
      g.add(badge);
    } else {
      // Exhaust pipe for combustion car
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.28, 8).rotateX(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 })
      );
      pipe.position.set(-0.48, 0.28, -1.85);
      g.add(pipe);
    }
    return g;
  }

  _buildHouses() {
    for (const cfg of this.houseLayoutBase) {
      const group = new THREE.Group();
      group.position.set(cfg.x, 0, cfg.z);
      this.root.add(group);

      const wallMat = new THREE.MeshStandardMaterial({ color: cfg.wall, roughness: 0.82 });
      const roofMat = new THREE.MeshStandardMaterial({ color: cfg.roof, roughness: 0.72 });

      if (cfg.walkIn) {
        // Walk-in Demo House 1 with open front doorway & interior energy equipment!
        const fl = new THREE.Mesh(
          new THREE.BoxGeometry(cfg.w, 0.18, cfg.d),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
        );
        fl.position.y = 0.09;
        fl.receiveShadow = true;
        group.add(fl);
        this.teleportMeshes.push(fl);

        const back = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, 0.2), wallMat);
        back.position.set(0, cfg.h / 2, -cfg.d / 2 + 0.1);
        group.add(back);
        const lWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, cfg.h, cfg.d), wallMat);
        lWall.position.set(-cfg.w / 2 + 0.1, cfg.h / 2, 0);
        group.add(lWall);
        const rWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, cfg.h, cfg.d), wallMat);
        rWall.position.set(cfg.w / 2 - 0.1, cfg.h / 2, 0);
        group.add(rWall);
        // Front wall with wide entry toward street (+z)
        const fL = new THREE.Mesh(new THREE.BoxGeometry(2.0, cfg.h, 0.2), wallMat);
        fL.position.set(-cfg.w / 2 + 1.0, cfg.h / 2, cfg.d / 2 - 0.1);
        group.add(fL);
        const fR = new THREE.Mesh(new THREE.BoxGeometry(2.0, cfg.h, 0.2), wallMat);
        fR.position.set(cfg.w / 2 - 1.0, cfg.h / 2, cfg.d / 2 - 0.1);
        group.add(fR);
        const fTop = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, 1.5, 0.2), wallMat);
        fTop.position.set(0, cfg.h - 0.75, cfg.d / 2 - 0.1);
        group.add(fTop);

        // Interior Battery Storage unit + HAK meter box
        const batUnit = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 1.75, 0.45),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0ea5e9, emissiveIntensity: 0.22 })
        );
        batUnit.position.set(-1.6, 1.0, -cfg.d / 2 + 0.55);
        group.add(batUnit);
        const hak = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.35, 0.28),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
        );
        hak.position.set(1.2, 1.35, -cfg.d / 2 + 0.42);
        group.add(hak);
        const indoorSign = new THREE.Mesh(
          new THREE.PlaneGeometry(2.4, 0.48),
          new THREE.MeshBasicMaterial({ map: makeTextTexture('H1 · SPEICHER & HAK', '#0f172a', '#38bdf8', 320, 64, 24) })
        );
        indoorSign.position.set(0, 2.65, -cfg.d / 2 + 0.26);
        group.add(indoorSign);

        group.userData.indoorBattery = batUnit;
      } else {
        const body = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), wallMat);
        body.position.y = cfg.h / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        // Decorative windows
        const winMat = new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x075985,
          emissiveIntensity: 0.15,
          roughness: 0.2,
        });
        const faceZ = -cfg.side * (cfg.d / 2 + 0.03);
        for (const wx of [-cfg.w * 0.26, 0, cfg.w * 0.26]) {
          const wMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.05), winMat);
          wMesh.position.set(wx, cfg.h * 0.62, faceZ);
          if (cfg.side > 0) wMesh.rotation.y = Math.PI;
          group.add(wMesh);
        }
      }

      // Pitched roof
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(cfg.w, cfg.d) * 0.72, 2.25, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(cfg.w / Math.max(cfg.w, cfg.d) * 1.08, 1, cfg.d / Math.max(cfg.w, cfg.d) * 1.08);
      roof.position.y = cfg.h + 1.12;
      roof.castShadow = true;
      group.add(roof);

      // Dynamic PV array group on roof
      const pvGroup = new THREE.Group();
      const pvMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        metalness: 0.72,
        roughness: 0.22,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.15,
      });
      for (let i = -2; i <= 2; i++) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 1.55), pvMat);
        panel.position.set(i * 1.06, cfg.h + 1.25, -cfg.side * 1.35);
        panel.rotation.x = cfg.side * 0.42;
        pvGroup.add(panel);
      }
      group.add(pvGroup);

      // Dynamic Heat Pump outdoor unit
      const hpGroup = new THREE.Group();
      hpGroup.position.set(cfg.w / 2 + 0.65, 0, -cfg.side * 1.4);
      const hpBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.96, 0.48),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 })
      );
      hpBox.position.y = 0.56;
      hpGroup.add(hpBox);
      const fanBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.09, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      fanBlade.position.set(0, 0.56, 0.26);
      hpGroup.add(fanBlade);
      this.fans.push({ mesh: fanBlade, active: false });
      const flexRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.045, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      flexRing.position.set(0, 1.25, 0);
      flexRing.rotation.x = Math.PI / 2;
      flexRing.visible = false;
      hpGroup.add(flexRing);
      group.add(hpGroup);

      // Wallbox & glowing charging cable
      const wb = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.5, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
      );
      wb.position.set(-cfg.w / 2 - 0.14, 1.35, -cfg.side * 1.5);
      group.add(wb);
      const wbLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const wbLed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), wbLedMat);
      wbLed.position.set(-cfg.w / 2 - 0.28, 1.48, -cfg.side * 1.5);
      group.add(wbLed);

      // Driveway vehicle (swaps between ICE & EV)
      const carSlot = new THREE.Group();
      carSlot.position.set(-cfg.w / 2 - 1.9, 0, -cfg.side * 0.4);
      carSlot.rotation.y = Math.PI / 2;
      group.add(carSlot);
      const iceCar = this._createCarMesh('ice');
      const evCar = this._createCarMesh('ev');
      carSlot.add(iceCar);
      carSlot.add(evCar);

      const cableMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const chargeCable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 6), cableMat);
      chargeCable.position.set(-cfg.w / 2 - 1.0, 0.95, -cfg.side * 1.05);
      chargeCable.rotation.z = Math.PI / 2.6;
      group.add(chargeCable);

      // Floating house badge
      const hNum = cfg.id.replace('house_', 'H');
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 0.48),
        new THREE.MeshBasicMaterial({ map: makeTextTexture(hNum + (cfg.walkIn ? ' · WALK-IN' : ''), '#0f172a', '#e2e8f0', 220, 60, 26), side: THREE.DoubleSide })
      );
      badge.position.set(0, cfg.h + 3.0, 0);
      group.add(badge);

      // Clickable invisible bounding box
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.w + 3.8, cfg.h + 2.5, cfg.d + 1.5),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.set(-0.6, (cfg.h + 2.2) / 2, 0);
      hitBox.userData = { targetType: 'house', targetId: cfg.id };
      group.add(hitBox);
      this.interactables.push(hitBox);

      this.houseObjects.set(cfg.id, {
        cfg,
        group,
        pvGroup,
        hpGroup,
        fanBlade,
        flexRing,
        wbLedMat,
        iceCar,
        evCar,
        chargeCable,
      });
    }
  }

  _buildTreesAndLamps() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
    const treeCoords = [[-22, 9.5], [-9, 9.8], [5, -9.8], [19, 9.2], [-9, -10.5], [22, -10.5]];
    for (const [x, z] of treeCoords) {
      const tr = new THREE.Group();
      tr.position.set(x, 0, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.8, 7), trunkMat);
      trunk.position.y = 0.9;
      tr.add(trunk);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), leafMat);
      crown.position.y = 2.7;
      crown.castShadow = true;
      tr.add(crown);
      this.root.add(tr);
    }

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 });
    for (const lx of [-18, -6, 6, 18]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 8), poleMat);
      pole.position.set(lx, 2.3, 3.6);
      this.root.add(pole);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.0,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bulbMat);
      bulb.position.set(lx, 4.65, 3.35);
      this.root.add(bulb);
      this.lamps.push(bulbMat);
    }
  }

  _buildSelectionRing() {
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.05, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    this.selectionRing.position.y = 0.16;
    this.selectionRing.visible = false;
    this.root.add(this.selectionRing);
  }

  setRadarMode(enabled) {
    this.radarEnabled = Boolean(enabled);
    if (this.radarEnabled) {
      this.roadMat.opacity = 0.24;
      this.roadMat.depthWrite = false;
      this.sidewalkMat.opacity = 0.28;
      this.sidewalkMat.depthWrite = false;
      this.grassMat.opacity = 0.34;
      this.grassMat.depthWrite = false;
    } else {
      this.roadMat.opacity = 1.0;
      this.roadMat.depthWrite = true;
      this.sidewalkMat.opacity = 1.0;
      this.sidewalkMat.depthWrite = true;
      this.grassMat.opacity = 1.0;
      this.grassMat.depthWrite = true;
    }
  }

  setSelected(targetType, targetId) {
    if (!targetType || !targetId) {
      this.selectionRing.visible = false;
      return;
    }
    if (targetType === 'house') {
      const ho = this.houseObjects.get(targetId);
      if (ho) {
        this.selectionRing.visible = true;
        this.selectionRing.scale.set(1.6, 1, 1.4);
        this.selectionRing.position.set(ho.group.position.x, 0.18, ho.group.position.z);
      }
    } else if (targetType === 'trafo') {
      this.selectionRing.visible = true;
      this.selectionRing.scale.set(1.3, 1, 1.1);
      this.selectionRing.position.set(this.trafoGroup.position.x, 0.18, this.trafoGroup.position.z);
    } else if (targetType === 'charger') {
      this.selectionRing.visible = true;
      this.selectionRing.scale.set(1.25, 1, 1.0);
      this.selectionRing.position.set(this.chargerGroup.position.x, 0.18, this.chargerGroup.position.z);
    } else if (targetType === 'line') {
      const lo = this.lineObjects.get(targetId);
      if (lo) {
        this.selectionRing.visible = true;
        this.selectionRing.scale.set(1.6, 1, 0.65);
        this.selectionRing.position.set((lo.seg.x1 + lo.seg.x2) / 2, -0.6, lo.seg.z);
      }
    }
  }

  applySnapshot(state, sim) {
    if (!state || !sim) return;
    const snap = sim.snapshot;

    // Density visual spacing adjustment (rural spreads houses slightly wider)
    this.density = state.density;
    const spreadX = state.density === 'rural' ? 1.24 : 1.0;
    const spreadZ = state.density === 'rural' ? 1.16 : 1.0;
    for (const [id, ho] of this.houseObjects.entries()) {
      ho.group.position.x = ho.cfg.x * spreadX;
      ho.group.position.z = ho.cfg.z * spreadZ;
      const drop = this.serviceDrops.get(id);
      if (drop) drop.position.x = ho.group.position.x;
    }

    // Time-of-day sky & lighting
    const h = Number(state.hour ?? 12);
    const dayPhase = Math.max(0, Math.sin(((h - 6) / 12) * Math.PI));
    const isSummer = state.day_type === 'summer_sunday';
    const skyDay = new THREE.Color(isSummer ? 0x67b4f5 : 0x5c7f9e);
    const skyNight = new THREE.Color(0x091326);
    const bg = skyNight.clone().lerp(skyDay, Math.pow(dayPhase, 0.7));
    this.scene.background = bg;
    this.sunLight.intensity = 0.22 + dayPhase * (isSummer ? 1.55 : 1.1);
    const sunAngle = ((h - 6) / 12) * Math.PI;
    this.sunLight.position.set(Math.cos(sunAngle) * 28, Math.max(5, Math.sin(sunAngle) * 32), 18);
    this.hemiLight.intensity = 0.35 + dayPhase * 0.65;
    for (const lamp of this.lamps) {
      lamp.emissiveIntensity = dayPhase < 0.25 ? 1.4 : 0.0;
    }

    // Substation visuals
    this.rontLed.material.color.setHex(state.trafo.ront_enabled ? 0x38bdf8 : 0x475569);
    const trHex = statusColorHex(snap.trafo.status);
    this.trafoBeaconMat.color.setHex(trHex);
    this.trafoBeaconMat.emissive.setHex(trHex);
    this.warnBeacons[0].status = snap.trafo.status;

    // Houses assets
    let fanIdx = 0;
    for (const hCfg of state.houses) {
      const ho = this.houseObjects.get(hCfg.id);
      if (!ho) continue;
      // PV panels scale by 0 / 10 / 20 kWp
      ho.pvGroup.visible = hCfg.pv_kwp > 0;
      const pvVisibleCount = hCfg.pv_kwp >= 20 ? 5 : hCfg.pv_kwp >= 10 ? 3 : 0;
      ho.pvGroup.children.forEach((p, idx) => {
        p.visible = idx < pvVisibleCount;
      });
      // Heat pump + §14a ring
      ho.hpGroup.visible = hCfg.heat_pump_kw > 0;
      ho.flexRing.visible = hCfg.hp_flex_14a && hCfg.heat_pump_kw > 0;
      if (this.fans[fanIdx]) this.fans[fanIdx].active = hCfg.heat_pump_kw > 0;
      fanIdx++;

      // Indoor battery visibility on walk-in House 1
      if (ho.group.userData.indoorBattery) {
        ho.group.userData.indoorBattery.visible = hCfg.battery_kwh > 0;
      }

      // Vehicle & charging cable
      const isEv = hCfg.vehicle_type === 'ev';
      ho.iceCar.visible = !isEv;
      ho.evCar.visible = isEv;
      ho.chargeCable.visible = isEv && hCfg.wallbox_kw > 0;
      ho.wbLedMat.color.setHex(isEv ? 0x38bdf8 : 0x22c55e);
    }

    // Public charger EVs
    this.pubEvMeshes.forEach((m, idx) => {
      m.visible = idx < state.public_charger.active_evs;
    });

    // Underground feeder cables color, radius & flow direction
    for (const [lid, lo] of this.lineObjects.entries()) {
      const ld = snap.lines[lid];
      if (!ld) continue;
      const hex = statusColorHex(ld.status);
      lo.mat.color.setHex(hex);
      lo.mat.emissive.setHex(hex);
      lo.mat.emissiveIntensity = this.radarEnabled ? 0.72 : 0.4;
      const radScale = ld.cable_type === 'NAYY_4x240' ? 1.55 : 1.0;
      lo.mesh.scale.set(1, radScale, radScale);
      for (const fp of this.flowParticles) {
        if (fp.segId === lid) {
          fp.dir = ld.flow_direction === 'reverse' ? -1 : 1;
          fp.speed = Math.max(0.08, Math.min(0.65, (ld.load_pct / 100) * 0.48));
          fp.mesh.material.color.setHex(ld.flow_direction === 'reverse' ? 0xfde047 : 0x67e8f9);
        }
      }
    }
  }

  updateAvatars(avatars, ownUserId) {
    const alive = new Set();
    for (const av of avatars) {
      if (av.user_id === ownUserId) continue;
      alive.add(av.user_id);
      let mesh = this.avatarMeshes.get(av.user_id);
      if (!mesh) {
        mesh = new THREE.Group();
        const torso = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.28, 0.9, 10),
          new THREE.MeshStandardMaterial({ color: av.role === 'lecturer' ? 0xf59e0b : 0x38bdf8 })
        );
        torso.position.y = 0.95;
        mesh.add(torso);
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 12, 12),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
        );
        head.position.y = 1.62;
        mesh.add(head);
        const tag = new THREE.Mesh(
          new THREE.PlaneGeometry(0.95, 0.26),
          new THREE.MeshBasicMaterial({ map: makeTextTexture(av.user_id, '#0f172a', '#bae6fd', 180, 50, 26), side: THREE.DoubleSide })
        );
        tag.position.y = 2.02;
        mesh.add(tag);
        this.root.add(mesh);
        this.avatarMeshes.set(av.user_id, mesh);
      }
      mesh.position.set(av.pos[0], 0, av.pos[2]);
      mesh.rotation.y = av.rot_y || 0;
    }

    for (const [uid, mesh] of this.avatarMeshes.entries()) {
      if (!alive.has(uid)) {
        this.root.remove(mesh);
        this.avatarMeshes.delete(uid);
      }
    }
  }

  tick(dt) {
    this.timeSec += dt;
    // Animate underground energy flow particles
    for (const fp of this.flowParticles) {
      fp.t = (fp.t + fp.dir * fp.speed * dt + 10) % 1;
      fp.mesh.position.x = fp.x1 + fp.t * (fp.x2 - fp.x1);
    }
    // Spin active heat pump fans
    for (const f of this.fans) {
      if (f.active) f.mesh.rotation.z += dt * 7.5;
    }
    // Blink critical warning beacon
    for (const b of this.warnBeacons) {
      if (b.status === 'critical') {
        b.mat.emissiveIntensity = 0.5 + 0.9 * (0.5 + 0.5 * Math.sin(this.timeSec * 8.0));
      } else {
        b.mat.emissiveIntensity = 0.65;
      }
    }
    if (this.selectionRing.visible) {
      this.selectionRing.material.opacity = 0.55 + 0.3 * Math.sin(this.timeSec * 4.0);
    }
  }
}
