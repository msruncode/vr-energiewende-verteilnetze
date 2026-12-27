import * as THREE from 'three';
import { TextureLibrary } from './textures.js';
import { buildArchitecturalHouse } from './buildings.js';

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

function makeHvWarningTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(64, 10);
  ctx.lineTo(118, 112);
  ctx.lineTo(10, 112);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚡', 64, 78);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Interactive, architecturally detailed, Meta-Quest-3-optimized 3D distribution grid scene.
 * Includes procedural PBR textures, atmospheric sky dome, sculpted vehicles,
 * walk-in substation & eco showhome, ground-radar transparency mode & flow particles.
 */
export class GridScene {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.texLib = new TextureLibrary();

    this.interactables = [];
    this.teleportMeshes = [];
    this.houseObjects = new Map();
    this.lineObjects = new Map();
    this.flowParticles = [];
    this.avatarMeshes = new Map();
    this.radarEnabled = false;
    this.density = 'urban';
    this.lamps = [];
    this.porchLights = [];
    this.glassMats = [];
    this.fans = [];
    this.warnBeacons = [];
    this.timeSec = 0;

    // Shared street/ground materials (fade cleanly in Ground Radar X-Ray mode)
    this.roadMat = new THREE.MeshStandardMaterial({
      map: this.texLib.getAsphalt(14, 1.4),
      roughness: 0.88,
      metalness: 0.05,
      transparent: true,
      opacity: 1.0,
    });
    this.sidewalkMat = new THREE.MeshStandardMaterial({
      map: this.texLib.getPaving(18, 1.2),
      roughness: 0.9,
      transparent: true,
      opacity: 1.0,
    });
    this.grassMat = new THREE.MeshStandardMaterial({
      map: this.texLib.getGrass(22, 14),
      roughness: 0.96,
      transparent: true,
      opacity: 1.0,
    });
    this.curbMat = new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.85,
      transparent: true,
      opacity: 1.0,
    });
    this.trenchWallMat = new THREE.MeshStandardMaterial({
      color: 0x3b2f26,
      roughness: 1.0,
      transparent: true,
      opacity: 0.94,
    });

    this.houseLayoutBase = [
      { id: 'house_1', type: 'EFH', x: -16.2, z: -8.6, side: -1, w: 6.8, h: 4.6, d: 6.0, walkIn: true },
      { id: 'house_2', type: 'MFH', x: -16.2, z: 9.0, side: 1, w: 8.6, h: 8.4, d: 6.4, walkIn: false },
      { id: 'house_3', type: 'DHH', x: -1.8, z: -8.6, side: -1, w: 7.4, h: 4.9, d: 5.9, walkIn: false },
      { id: 'house_4', type: 'Altbau', x: -1.8, z: 8.8, side: 1, w: 6.8, h: 5.6, d: 5.8, walkIn: false },
      { id: 'house_5', type: 'Reihenhaus', x: 12.2, z: -8.6, side: -1, w: 7.0, h: 5.2, d: 5.6, walkIn: false },
      { id: 'house_6', type: 'Mischbau', x: 12.2, z: 8.8, side: 1, w: 8.0, h: 6.9, d: 6.2, walkIn: false },
    ];

    this._buildSkyDomeAndLights();
    this._buildGroundAndRoad();
    this._buildUndergroundUtilities();
    this._buildSubstationAndCabinet();
    this._buildPublicCharger();
    this._buildHouses();
    this._buildTreesAndLamps();
    this._buildSelectionRing();
  }

  _buildSkyDomeAndLights() {
    this.skyUniforms = {
      topColor: { value: new THREE.Color(0x2867b2) },
      horizonColor: { value: new THREE.Color(0xb8dcfa) },
      bottomColor: { value: new THREE.Color(0x475569) },
    };
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(h, 0.55))
            : mix(horizonColor, bottomColor, min(1.0, -h * 4.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(165, 24, 16), skyMat);
    this.scene.add(sky);

    this.scene.fog = new THREE.FogExp2(0x9bc4e8, 0.0068);

    this.hemiLight = new THREE.HemisphereLight(0xd9efff, 0x5c6652, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4dd, 1.85);
    this.sunLight.position.set(22, 32, 20);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 96;
    const s = 38;
    this.sunLight.shadow.camera.left = -s;
    this.sunLight.shadow.camera.right = s;
    this.sunLight.shadow.camera.top = s;
    this.sunLight.shadow.camera.bottom = -s;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    // Subtle cool sky fill light from opposite side for crisp architectural shading
    this.fillLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    this.fillLight.position.set(-20, 14, -18);
    this.scene.add(this.fillLight);
  }

  _buildGroundAndRoad() {
    // Subsurface earth beneath trench
    const earth = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 130),
      new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 1.0 })
    );
    earth.rotation.x = -Math.PI / 2;
    earth.position.y = -2.25;
    this.root.add(earth);

    // Grass plane (fades in Ground Radar mode)
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(150, 96), this.grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    this.root.add(grass);
    this.teleportMeshes.push(grass);

    // Distant rolling hills silhouette for depth
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b6040, roughness: 0.98 });
    const hills = [
      { x: -38, z: -48, r: 28, sy: 0.24 },
      { x: 10, z: -54, r: 34, sy: 0.28 },
      { x: 52, z: -44, r: 26, sy: 0.22 },
      { x: -45, z: 46, r: 26, sy: 0.2 },
      { x: 25, z: 48, r: 30, sy: 0.22 },
    ];
    for (const h of hills) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(h.r, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillMat);
      m.scale.set(1.2, h.sy, 0.85);
      m.position.set(h.x, -0.3, h.z);
      this.root.add(m);
    }

    // Asphalt road
    const road = new THREE.Mesh(new THREE.BoxGeometry(74, 0.12, 6.2), this.roadMat);
    road.position.set(0, 0.04, 0);
    road.receiveShadow = true;
    this.root.add(road);
    this.teleportMeshes.push(road);

    // Road edge solid white lines + dashed centerline
    const markMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.78 });
    for (const sz of [-2.85, 2.85]) {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(72, 0.11), markMat);
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(0, 0.11, sz);
      this.root.add(edge);
    }
    for (let x = -32; x <= 32; x += 4.2) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.14), markMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.11, 0);
      this.root.add(m);
    }

    // Curbs & interlocking paver sidewalks
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(74, 0.2, 0.22), this.curbMat);
      curb.position.set(0, 0.1, side * 3.16);
      curb.receiveShadow = true;
      this.root.add(curb);

      const sw = new THREE.Mesh(new THREE.BoxGeometry(74, 0.16, 2.0), this.sidewalkMat);
      sw.position.set(0, 0.08, side * 4.25);
      sw.receiveShadow = true;
      this.root.add(sw);
      this.teleportMeshes.push(sw);
    }
  }

  _buildUndergroundUtilities() {
    this.undergroundGroup = new THREE.Group();
    this.root.add(this.undergroundGroup);

    // Gravel trench bed
    const trench = new THREE.Mesh(new THREE.BoxGeometry(54, 0.14, 4.0), this.trenchWallMat);
    trench.position.set(-1, -1.42, 0);
    this.undergroundGroup.add(trench);

    const segDefs = [
      { id: 'line_1', label: 'L1', x1: -25.0, x2: -8.0, z: -0.5 },
      { id: 'line_2', label: 'L2', x1: -8.0, x2: 6.0, z: -0.5 },
      { id: 'line_3', label: 'L3', x1: 6.0, x2: 20.5, z: -0.5 },
    ];
    for (const seg of segDefs) {
      const len = seg.x2 - seg.x1;
      const geo = new THREE.CylinderGeometry(0.15, 0.15, len, 14);
      geo.rotateZ(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x166534,
        emissiveIntensity: 0.45,
        roughness: 0.32,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((seg.x1 + seg.x2) / 2, -0.78, seg.z);
      mesh.userData = { targetType: 'line', targetId: seg.id };
      this.undergroundGroup.add(mesh);
      this.interactables.push(mesh);

      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
        );
        p.position.set(seg.x1 + (i / 4) * len, -0.78, seg.z);
        this.undergroundGroup.add(p);
        this.flowParticles.push({ mesh: p, segId: seg.id, t: i / 4, x1: seg.x1, x2: seg.x2, z: seg.z, dir: 1, speed: 0.25 });
      }
      this.lineObjects.set(seg.id, { mesh, mat, seg });
    }

    // Vertical riser from substation to feeder L1
    const riserMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, emissiveIntensity: 0.4 });
    const riserTrafo = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.35, 10), riserMat);
    riserTrafo.position.set(-25, -0.2, -0.5);
    this.undergroundGroup.add(riserTrafo);

    // Service drops to all 6 houses
    this.serviceDrops = new Map();
    for (const h of this.houseLayoutBase) {
      const zStart = -0.5;
      const zEnd = h.z - h.side * (h.d * 0.42);
      const len = Math.abs(zEnd - zStart);
      const drop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, len, 8),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x075985, emissiveIntensity: 0.35 })
      );
      drop.rotation.x = Math.PI / 2;
      drop.position.set(h.x, -0.82, (zStart + zEnd) / 2);
      this.undergroundGroup.add(drop);
      this.serviceDrops.set(h.id, drop);
    }

    // District heating pipes (supply orange-red, return blue) & gas pipe (yellow)
    const heatSup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 50, 12).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12, emissiveIntensity: 0.3 })
    );
    heatSup.position.set(-1, -1.02, 0.72);
    this.undergroundGroup.add(heatSup);

    const heatRet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 50, 12).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1e3a8a, emissiveIntensity: 0.3 })
    );
    heatRet.position.set(-1, -1.02, 1.05);
    this.undergroundGroup.add(heatRet);

    const gasPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 50, 12).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0x713f12, emissiveIntensity: 0.25 })
    );
    gasPipe.position.set(-1, -0.96, -1.25);
    this.undergroundGroup.add(gasPipe);
  }

  _buildSubstationAndCabinet() {
    // Architectural walk-in Transformer Substation (Trafostation)
    this.trafoGroup = new THREE.Group();
    this.trafoGroup.position.set(-25, 0, -6.2);
    this.root.add(this.trafoGroup);

    const plaster = this.texLib.getPlaster(0xd8dde3, 9, 2, 1.5);
    const wallMat = new THREE.MeshStandardMaterial({ map: plaster.map, bumpMap: plaster.bumpMap, bumpScale: 0.03, roughness: 0.8 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62, metalness: 0.3 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.55 });
    const louverMat = new THREE.MeshStandardMaterial({ map: this.texLib.getLouver(), roughness: 0.55, metalness: 0.45 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 4.6), floorMat);
    floor.position.y = 0.11;
    floor.receiveShadow = true;
    this.trafoGroup.add(floor);
    this.teleportMeshes.push(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.3, 0.24), wallMat);
    backWall.position.set(0, 1.75, -2.18);
    backWall.castShadow = true;
    this.trafoGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.3, 4.6), wallMat);
    leftWall.position.set(-2.78, 1.75, 0);
    leftWall.castShadow = true;
    this.trafoGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.3, 4.6), wallMat);
    rightWall.position.set(2.78, 1.75, 0);
    rightWall.castShadow = true;
    this.trafoGroup.add(rightWall);

    // Ventilation louver grilles on side walls
    for (const sx of [-1, 1]) {
      const vent = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), louverMat);
      vent.position.set(sx * 2.91, 1.9, 0);
      vent.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.trafoGroup.add(vent);
    }

    // Front framing + wide open steel double doors
    const fL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.3, 0.24), wallMat);
    fL.position.set(-2.32, 1.75, 2.18);
    this.trafoGroup.add(fL);
    const fR = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.3, 0.24), wallMat);
    fR.position.set(2.32, 1.75, 2.18);
    this.trafoGroup.add(fR);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.65, 0.24), wallMat);
    lintel.position.set(0, 3.08, 2.18);
    this.trafoGroup.add(lintel);

    // Open double doors swung outward
    const openDoorL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.65, 0.08), doorMat);
    openDoorL.position.set(-2.15, 1.48, 2.75);
    openDoorL.rotation.y = -0.75;
    openDoorL.castShadow = true;
    this.trafoGroup.add(openDoorL);
    const openDoorR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.65, 0.08), doorMat);
    openDoorR.position.set(2.15, 1.48, 2.75);
    openDoorR.rotation.y = 0.75;
    openDoorR.castShadow = true;
    this.trafoGroup.add(openDoorR);

    // Yellow HV warning sign on door
    const warnSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.45),
      new THREE.MeshBasicMaterial({ map: makeHvWarningTexture(), transparent: true })
    );
    warnSign.position.set(-2.32, 2.05, 2.32);
    this.trafoGroup.add(warnSign);

    // Overhanging roof slab + parapet trim
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.28, 5.15), roofMat);
    roof.position.set(0, 3.52, 0);
    roof.castShadow = true;
    this.trafoGroup.add(roof);

    // Yellow safety line on substation floor
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(5.0, 0.12).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    stripe.position.set(0, 0.23, 0.55);
    this.trafoGroup.add(stripe);

    // Detailed Oil Transformer Tank + Cooling Fins + Conservator Drum + Copper Busbars
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.65, 1.28),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 })
    );
    tank.position.set(-0.65, 1.05, -0.5);
    tank.castShadow = true;
    this.trafoGroup.add(tank);

    for (let i = -3; i <= 3; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 1.38, 1.56),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.32 })
      );
      fin.position.set(-0.65 + i * 0.23, 1.05, -0.5);
      this.trafoGroup.add(fin);
    }

    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 1.45, 14).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.3 })
    );
    drum.position.set(-0.65, 2.38, -0.82);
    this.trafoGroup.add(drum);

    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.22 });
    for (let i = -1; i <= 1; i++) {
      const ins = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 0.52, 12),
        new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.25 })
      );
      ins.position.set(-0.65 + i * 0.48, 2.1, -0.32);
      this.trafoGroup.add(ins);
      const bus = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.0), copperMat);
      bus.position.set(-0.65 + i * 0.48, 2.38, 0.1);
      this.trafoGroup.add(bus);
    }

    // rONT control cabinet
    const rontBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.98, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.4, roughness: 0.45 })
    );
    rontBox.position.set(1.55, 1.2, -1.15);
    this.trafoGroup.add(rontBox);

    this.rontLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x64748b })
    );
    this.rontLed.position.set(1.55, 1.82, -0.86);
    this.trafoGroup.add(this.rontLed);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.68),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('TRAFOSTATION · rONT', '#0f172a', '#fde047', 400, 86, 26) })
    );
    sign.position.set(0, 3.08, 2.32);
    this.trafoGroup.add(sign);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.85,
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.38, 12), beaconMat);
    beacon.position.set(2.3, 3.85, 1.8);
    this.trafoGroup.add(beacon);
    this.trafoBeaconMat = beaconMat;
    this.warnBeacons.push({ mat: beaconMat, status: 'ok' });

    const trafoHit = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 3.6, 4.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    trafoHit.position.set(0, 1.8, 0);
    trafoHit.userData = { targetType: 'trafo', targetId: 'trafo_1' };
    this.trafoGroup.add(trafoHit);
    this.interactables.push(trafoHit);

    // Cable distribution cabinet (KVS)
    const kvs = new THREE.Group();
    kvs.position.set(-8, 0, -4.4);
    const kvsBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.4, 0.56),
      new THREE.MeshStandardMaterial({ color: 0xa1a8b3, metalness: 0.35, roughness: 0.5 })
    );
    kvsBody.position.y = 0.72;
    kvsBody.castShadow = true;
    kvsBody.userData = { targetType: 'line', targetId: 'line_2' };
    kvs.add(kvsBody);
    const kvsLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.28),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('KVS · K2', '#1e293b', '#38bdf8', 192, 56, 28) })
    );
    kvsLabel.position.set(0, 1.08, 0.29);
    kvs.add(kvsLabel);
    this.root.add(kvs);
    this.interactables.push(kvsBody);
  }

  _buildPublicCharger() {
    this.chargerGroup = new THREE.Group();
    this.chargerGroup.position.set(20.5, 0, -5.0);
    this.root.add(this.chargerGroup);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.14, 4.8),
      new THREE.MeshStandardMaterial({ map: this.texLib.getPaving(4, 3), roughness: 0.9 })
    );
    pad.position.y = 0.07;
    pad.receiveShadow = true;
    this.chargerGroup.add(pad);

    // Painted EV parking bay borders
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const bx of [-3.0, 0, 3.0]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 3.6).rotateX(-Math.PI / 2), lineMat);
      strip.position.set(bx, 0.15, 0.45);
      this.chargerGroup.add(strip);
    }

    // Modern sleek dual-port charging column + canopy
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.95, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.3, roughness: 0.3 })
    );
    pillar.position.set(0, 1.05, -1.55);
    pillar.castShadow = true;
    pillar.userData = { targetType: 'charger', targetId: 'charger_pub_1' };
    this.chargerGroup.add(pillar);
    this.interactables.push(pillar);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.12, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 })
    );
    roof.position.set(0, 2.85, -1.1);
    roof.castShadow = true;
    this.chargerGroup.add(roof);
    for (const sx of [-2.4, 2.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.85, 8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
      post.position.set(sx, 1.42, -1.85);
      this.chargerGroup.add(post);
    }

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.38),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('2×22kW', '#022c22', '#34d399', 160, 100, 30) })
    );
    screen.position.set(0, 1.42, -1.31);
    this.chargerGroup.add(screen);

    this.pubEvMeshes = [];
    for (let i = 0; i < 2; i++) {
      const ev = this._createCarMesh('ev');
      ev.position.set(i === 0 ? -1.5 : 1.5, 0.14, 0.55);
      ev.userData = { targetType: 'charger', targetId: 'charger_pub_1' };
      this.chargerGroup.add(ev);
      this.pubEvMeshes.push(ev);
    }
  }

  _createCarMesh(type = 'ice') {
    const g = new THREE.Group();
    const isEv = type === 'ev';
    const paint = isEv ? 0xe0f2fe : 0x4b5563;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: paint,
      metalness: 0.62,
      roughness: 0.24,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.08,
    });

    // Lower sculpted chassis
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 3.85), bodyMat);
    lower.position.y = 0.52;
    lower.castShadow = true;
    g.add(lower);

    // Tapered cabin greenhouse
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 1.78), bodyMat);
    roof.position.set(0, 1.0, -0.2);
    roof.castShadow = true;
    g.add(roof);

    // Sloped windshield & rear glass
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.62), glassMat);
    wind.position.set(0, 0.98, 0.82);
    wind.rotation.x = -0.68;
    g.add(wind);

    const rearW = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.56), glassMat);
    rearW.position.set(0, 0.98, -1.2);
    rearW.rotation.x = Math.PI + 0.62;
    g.add(rearW);

    // Side window strips
    for (const sx of [-0.75, 0.75]) {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.36), glassMat);
      sw.position.set(sx, 1.02, -0.2);
      sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(sw);
    }

    // Wheels with alloy rims
    const tireGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16).rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92 });
    const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12).rotateZ(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.22 });
    for (const [wx, wz] of [[-0.86, 1.18], [0.86, 1.18], [-0.86, -1.18], [0.86, -1.18]]) {
      const w = new THREE.Mesh(tireGeo, tireMat);
      w.position.set(wx, 0.32, wz);
      g.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.set(wx, 0.32, wz);
      g.add(r);
    }

    // Headlights & taillights
    const hlMat = new THREE.MeshBasicMaterial({ color: isEv ? 0xe0f2fe : 0xfef3c7 });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.05), hlMat);
      hl.position.set(lx, 0.62, 1.94);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.05), tlMat);
      tl.position.set(lx, 0.64, -1.94);
      g.add(tl);
    }

    if (isEv) {
      // Glowing cyan EV trim strip + green E-plate badge
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.05, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
      );
      strip.position.set(0, 0.48, 1.94);
      g.add(strip);
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.15, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x22c55e })
      );
      badge.position.set(0, 0.38, 1.94);
      g.add(badge);
    } else {
      const grill = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.22, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7 })
      );
      grill.position.set(0, 0.48, 1.94);
      g.add(grill);
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.26, 8).rotateX(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 })
      );
      pipe.position.set(-0.5, 0.28, -1.98);
      g.add(pipe);
    }
    return g;
  }

  _buildHouses() {
    for (const cfg of this.houseLayoutBase) {
      const ho = buildArchitecturalHouse({
        cfg,
        texLib: this.texLib,
        carFactory: (type) => this._createCarMesh(type),
        interactables: this.interactables,
        teleportMeshes: this.teleportMeshes,
        fans: this.fans,
        glassMats: this.glassMats,
        porchLights: this.porchLights,
      });
      this.root.add(ho.group);
      this.houseObjects.set(cfg.id, ho);
    }
  }

  _buildTreesAndLamps() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.95 });
    const leafShades = [0x2f6a34, 0x3a7d3c, 0x25592b, 0x458b42];
    const treeSpecs = [
      [-23.5, 10.2, 1.15],
      [-9.2, 10.4, 1.0],
      [5.4, -10.5, 1.12],
      [20.2, 10.2, 1.05],
      [-9.0, -11.0, 0.95],
      [23.2, -10.8, 1.08],
      [-28.5, -1.0, 1.2],
      [27.5, 7.5, 1.15],
      [-27.5, 14.5, 1.25],
      [4.5, 14.0, 1.1],
    ];
    treeSpecs.forEach(([x, z, scale], idx) => {
      const tr = new THREE.Group();
      tr.position.set(x, 0, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 2.2 * scale, 8), trunkMat);
      trunk.position.y = 1.1 * scale;
      trunk.castShadow = true;
      tr.add(trunk);

      const leafMat = new THREE.MeshStandardMaterial({ color: leafShades[idx % leafShades.length], roughness: 0.88 });
      const offsets = [
        [0, 3.05, 0, 1.55],
        [-0.75, 2.65, 0.45, 1.08],
        [0.72, 2.7, -0.35, 1.12],
        [0.15, 3.65, 0.25, 0.98],
      ];
      for (const [ox, oy, oz, rad] of offsets) {
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * scale, 1), leafMat);
        crown.position.set(ox * scale, oy * scale, oz * scale);
        crown.castShadow = true;
        tr.add(crown);
      }
      this.root.add(tr);
    });

    // Sleek modern streetlamps along sidewalk
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    for (const lx of [-20, -6.5, 6.5, 19.5]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 5.2, 8), poleMat);
      pole.position.set(lx, 2.6, 3.65);
      pole.castShadow = true;
      this.root.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.15), poleMat);
      arm.position.set(lx, 5.15, 3.12);
      this.root.add(arm);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.52), poleMat);
      head.position.set(lx, 5.12, 2.62);
      this.root.add(head);

      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.0,
      });
      const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.42).rotateX(Math.PI / 2), bulbMat);
      bulb.position.set(lx, 5.07, 2.62);
      this.root.add(bulb);
      this.lamps.push(bulbMat);
    }
  }

  _buildSelectionRing() {
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(2.7, 3.1, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    this.selectionRing.position.y = 0.17;
    this.selectionRing.visible = false;
    this.root.add(this.selectionRing);
  }

  setRadarMode(enabled) {
    this.radarEnabled = Boolean(enabled);
    if (this.radarEnabled) {
      this.roadMat.opacity = 0.22;
      this.roadMat.depthWrite = false;
      this.sidewalkMat.opacity = 0.26;
      this.sidewalkMat.depthWrite = false;
      this.grassMat.opacity = 0.34;
      this.grassMat.depthWrite = false;
      this.curbMat.opacity = 0.32;
      this.curbMat.depthWrite = false;
    } else {
      this.roadMat.opacity = 1.0;
      this.roadMat.depthWrite = true;
      this.sidewalkMat.opacity = 1.0;
      this.sidewalkMat.depthWrite = true;
      this.grassMat.opacity = 1.0;
      this.grassMat.depthWrite = true;
      this.curbMat.opacity = 1.0;
      this.curbMat.depthWrite = true;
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
        this.selectionRing.scale.set(1.65, 1, 1.42);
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

    this.density = state.density;
    const spreadX = state.density === 'rural' ? 1.24 : 1.0;
    const spreadZ = state.density === 'rural' ? 1.14 : 1.0;
    for (const [id, ho] of this.houseObjects.entries()) {
      ho.group.position.x = ho.cfg.x * spreadX;
      ho.group.position.z = ho.cfg.z * spreadZ;
      const drop = this.serviceDrops.get(id);
      if (drop) drop.position.x = ho.group.position.x;
    }

    // Dynamic sky dome, sun angle, fog & warm evening window lighting
    const h = Number(state.hour ?? 14);
    const dayPhase = Math.max(0, Math.sin(((h - 6) / 12) * Math.PI));
    const golden = Math.max(0, 1 - Math.abs(dayPhase - 0.28) * 2.8);
    const isSummer = state.day_type === 'summer_sunday';

    const topCol = new THREE.Color(0x0c1a36).lerp(
      new THREE.Color(isSummer ? 0x2f78d6 : 0x4b7bb0),
      Math.pow(dayPhase, 0.6)
    );
    const horCol = new THREE.Color(0x1f3154)
      .lerp(new THREE.Color(isSummer ? 0xd8ecff : 0xc6dcf0), Math.pow(dayPhase, 0.55))
      .lerp(new THREE.Color(0xfbbf88), golden * 0.52);

    this.skyUniforms.topColor.value.copy(topCol);
    this.skyUniforms.horizonColor.value.copy(horCol);
    this.scene.fog.color.copy(horCol);

    this.sunLight.intensity = 0.28 + dayPhase * (isSummer ? 1.9 : 1.35);
    this.sunLight.color.set(golden > 0.35 ? 0xffd29d : 0xfff7e6);
    const sunAngle = ((h - 6) / 12) * Math.PI;
    this.sunLight.position.set(Math.cos(sunAngle) * 34, Math.max(8, Math.sin(sunAngle) * 36), 22);
    this.hemiLight.intensity = 0.32 + dayPhase * 0.68;

    const nightFactor = dayPhase < 0.28 ? Math.min(1, (0.28 - dayPhase) / 0.28) : 0;
    for (const lamp of this.lamps) {
      lamp.emissiveIntensity = nightFactor * 2.2;
    }
    for (const pl of this.porchLights) {
      pl.emissiveIntensity = 0.15 + nightFactor * 1.6;
    }
    for (const gm of this.glassMats) {
      gm.emissiveIntensity = nightFactor * 0.95;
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
      ho.pvGroup.visible = hCfg.pv_kwp > 0;
      const maxP = ho.pvGroup.children.length;
      const pvVisibleCount = hCfg.pv_kwp >= 20 ? maxP : hCfg.pv_kwp >= 10 ? Math.max(3, Math.floor(maxP * 0.6)) : 0;
      ho.pvGroup.children.forEach((p, idx) => {
        p.visible = idx < pvVisibleCount;
      });
      ho.hpGroup.visible = hCfg.heat_pump_kw > 0;
      ho.flexRing.visible = hCfg.hp_flex_14a && hCfg.heat_pump_kw > 0;
      if (this.fans[fanIdx]) this.fans[fanIdx].active = hCfg.heat_pump_kw > 0;
      fanIdx++;

      if (ho.group.userData.indoorBattery) {
        ho.group.userData.indoorBattery.visible = hCfg.battery_kwh > 0;
      }

      const isEv = hCfg.vehicle_type === 'ev';
      ho.iceCar.visible = !isEv;
      ho.evCar.visible = isEv;
      ho.chargeCable.visible = isEv && hCfg.wallbox_kw > 0;
      ho.wbLedMat.color.setHex(isEv ? 0x38bdf8 : 0x22c55e);
    }

    this.pubEvMeshes.forEach((m, idx) => {
      m.visible = idx < state.public_charger.active_evs;
    });

    for (const [lid, lo] of this.lineObjects.entries()) {
      const ld = snap.lines[lid];
      if (!ld) continue;
      const hex = statusColorHex(ld.status);
      lo.mat.color.setHex(hex);
      lo.mat.emissive.setHex(hex);
      lo.mat.emissiveIntensity = this.radarEnabled ? 0.78 : 0.42;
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
    for (const fp of this.flowParticles) {
      fp.t = (fp.t + fp.dir * fp.speed * dt + 10) % 1;
      fp.mesh.position.x = fp.x1 + fp.t * (fp.x2 - fp.x1);
    }
    for (const f of this.fans) {
      if (f.active) f.mesh.rotation.z += dt * 7.5;
    }
    for (const b of this.warnBeacons) {
      if (b.status === 'critical') {
        b.mat.emissiveIntensity = 0.5 + 0.9 * (0.5 + 0.5 * Math.sin(this.timeSec * 8.0));
      } else {
        b.mat.emissiveIntensity = 0.65;
      }
    }
    if (this.selectionRing.visible) {
      this.selectionRing.material.opacity = 0.45 + 0.28 * Math.sin(this.timeSec * 4.0);
    }
  }
}
