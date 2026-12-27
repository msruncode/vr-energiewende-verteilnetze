import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { buildCyberHorizon } from './horizon.js';
import { buildWildlifeAndDetails } from './wildlifeAndDetails.js';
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
 * 2026 State-of-the-Art WebGL2 / WebXR distribution grid environment:
 * - Physical Rayleigh/Mie Sky shader + dynamic PMREM sky IBL reflections
 * - Animated clouds & rotating distant wind turbines
 * - Sculpted clearcoat ExtrudeGeometry vehicles
 * - Multi-branched botanical trees swaying gently in the wind
 * - Walk-in Eco Showhome & walk-in Transformer Substation with warm PointLights
 * - Ground-Radar X-Ray transparency mode with HDR-blooming power cables
 */
export class GridScene {
  constructor(scene, renderer = null) {
    this.scene = scene;
    this.renderer = renderer;
    this.pmrem = renderer ? new THREE.PMREMGenerator(renderer) : null;
    this.skyEnvScene = new THREE.Scene();
    this.iblSky = new Sky();
    this.iblSky.scale.setScalar(200);
    this.skyEnvScene.add(this.iblSky);
    this.lastIblKey = '';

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
    this.windRotors = [];
    this.treeCrowns = [];
    this.clouds = [];
    this.timeSec = 0;

    const asphalt = this.texLib.getAsphalt(14, 1.4);
    this.roadMat = new THREE.MeshStandardMaterial({
      map: asphalt.map,
      normalMap: asphalt.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: asphalt.roughnessMap,
      roughness: 1.0,
      metalness: 0.12,
      transparent: false,
      opacity: 1.0,
      depthWrite: true,
    });
    const paving = this.texLib.getPaving(18, 1.2);
    this.sidewalkMat = new THREE.MeshStandardMaterial({
      map: paving.map,
      normalMap: paving.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.88,
      transparent: false,
      opacity: 1.0,
      depthWrite: true,
    });
    this.grassMat = new THREE.MeshStandardMaterial({
      map: this.texLib.getGrass(22, 14),
      roughness: 0.95,
      transparent: false,
      opacity: 1.0,
      depthWrite: true,
    });
    this.curbMat = new THREE.MeshStandardMaterial({
      color: 0xa1a7b3,
      roughness: 0.85,
      transparent: false,
      opacity: 1.0,
      depthWrite: true,
    });
    this.trenchWallMat = new THREE.MeshStandardMaterial({
      color: 0x3b2f26,
      roughness: 1.0,
      transparent: true,
      opacity: 0.95,
    });

    this.houseLayoutBase = [
      { id: 'house_1', type: 'EFH', x: -16.2, z: -8.6, side: -1, w: 6.8, h: 4.6, d: 6.0, walkIn: true },
      { id: 'house_2', type: 'MFH', x: -16.2, z: 9.0, side: 1, w: 8.6, h: 8.4, d: 6.4, walkIn: false },
      { id: 'house_3', type: 'DHH', x: -1.8, z: -8.6, side: -1, w: 7.4, h: 4.9, d: 5.9, walkIn: false },
      { id: 'house_4', type: 'Altbau', x: -1.8, z: 8.8, side: 1, w: 6.8, h: 5.6, d: 5.8, walkIn: false },
      { id: 'house_5', type: 'Reihenhaus', x: 12.2, z: -8.6, side: -1, w: 7.0, h: 5.2, d: 5.6, walkIn: false },
      { id: 'house_6', type: 'Mischbau', x: 12.2, z: 8.8, side: 1, w: 8.0, h: 6.9, d: 6.2, walkIn: false },
    ];

    this._buildPhysicalSkyAndLights();
    this.horizon = buildCyberHorizon(this.scene, this.texLib.getCloudTexture());
    this.wildlife = buildWildlifeAndDetails(this.root);
    this.lampCones = [];
    this.lastDayPhase = 0.8;
    this.lastNightFactor = 0.0;
    this.lastTrafoLoad = 40;
    this._buildGroundAndRoad();
    this._buildUndergroundUtilities();
    this.undergroundGroup.visible = false; // Bugfix: never bleed through when Ground Radar is OFF!
    this._buildSubstationAndCabinet();
    this._buildPublicCharger();
    this._buildHouses();
    this._buildTreesAndLamps();
    this._buildWorldPortals();
    this._buildSelectionRing();
    this.savedFog = this.scene.fog;
    this.envRT = null;
    this.savedEnvIntensity = 0.6;
  }

  _buildWorldPortals() {
    this.portalRings = [];
    const mathColors = [0x38bdf8, 0xc084fc, 0x2dd4bf, 0xfbbf24, 0xfb7185, 0x34d399];
    this.houseLayoutBase.forEach((cfg, idx) => {
      const col = mathColors[idx % mathColors.length];
      const pz = cfg.side < 0 ? cfg.z + cfg.d * 0.5 + 1.35 : cfg.z - cfg.d * 0.5 - 1.35;
      const px = cfg.x + 1.45;
      const pad = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.055, 8, 28).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: col })
      );
      pad.position.set(px, 0.16, pz);
      pad.userData = { targetType: 'portal', targetId: `math_${cfg.id}` };
      this.root.add(pad);
      this.interactables.push(pad);

      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.38, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      core.position.set(px, 0.14, pz);
      core.userData = { targetType: 'portal', targetId: `math_${cfg.id}` };
      this.root.add(core);
      this.interactables.push(core);

      this.portalRings.push({ ring: pad, core, phase: idx * 0.9 });
    });

    // Computer Architecture Lab Portal Arch near Substation Plaza
    const archGroup = new THREE.Group();
    archGroup.position.set(-21.2, 0, 5.2);
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.09, 10, 32, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    arch.position.y = 0.95;
    arch.userData = { targetType: 'portal', targetId: 'computer_lab' };
    archGroup.add(arch);
    this.interactables.push(arch);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.02, 24),
      new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    disc.position.y = 1.05;
    disc.userData = { targetType: 'portal', targetId: 'computer_lab' };
    archGroup.add(disc);
    this.interactables.push(disc);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    [-1.15, 1.15].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.22), pillarMat);
      pil.position.set(px, 0.52, 0);
      archGroup.add(pil);
    });
    this.root.add(archGroup);
    this.portalRings.push({ ring: arch, core: disc, phase: 4.2 });

    // Mandelbrot Deep-Zoom & 3D Mandelbulb Portal Pad
    const mbPad = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.06, 8, 28).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf472b6 })
    );
    mbPad.position.set(-17.5, 0.16, 5.2);
    mbPad.userData = { targetType: 'portal', targetId: 'math_mandelbrot' };
    this.root.add(mbPad);
    this.interactables.push(mbPad);

    const mbCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0xf472b6,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    mbCore.position.set(-17.5, 0.14, 5.2);
    mbCore.userData = { targetType: 'portal', targetId: 'math_mandelbrot' };
    this.root.add(mbCore);
    this.interactables.push(mbCore);
    this.portalRings.push({ ring: mbPad, core: mbCore, phase: 5.5 });
  }

  setVisible(flag) {
    const show = Boolean(flag);
    if (!show && this.root.visible) {
      this.savedFog = this.scene.fog;
    }
    this.root.visible = show;
    this.sky.visible = show;
    if (this.horizon?.group) this.horizon.group.visible = show;
    this.hemiLight.visible = show;
    this.sunLight.visible = show;
    this.fillLight.visible = show;
    if (show) {
      this.scene.fog = this.savedFog;
      this.scene.environment = this.envRT ? this.envRT.texture : null;
      this.scene.environmentIntensity = this.savedEnvIntensity;
    } else {
      this.scene.fog = null;
      this.scene.environment = null;
    }
  }

  _buildPhysicalSkyAndLights() {
    // Crisp filmic atmospheric sky dome for direct view (never clips to white under Bloom)
    this.skyUniforms = {
      topColor: { value: new THREE.Color(0x1f62b8) },
      horizonColor: { value: new THREE.Color(0xbce0fb) },
      bottomColor: { value: new THREE.Color(0x475569) },
    };
    const skyDomeMat = new THREE.ShaderMaterial({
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
            ? mix(horizonColor, topColor, pow(h, 0.52))
            : mix(horizonColor, bottomColor, min(1.0, -h * 4.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(260, 28, 16), skyDomeMat);
    this.scene.add(this.sky);
    this.sunVec = new THREE.Vector3();

    this.scene.fog = new THREE.FogExp2(0xc8e0f7, 0.0054);

    this.hemiLight = new THREE.HemisphereLight(0xd9efff, 0x5c6652, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e0, 2.2);
    this.sunLight.position.set(22, 34, 22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 100;
    const s = 38;
    this.sunLight.shadow.camera.left = -s;
    this.sunLight.shadow.camera.right = s;
    this.sunLight.shadow.camera.top = s;
    this.sunLight.shadow.camera.bottom = -s;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    this.fillLight.position.set(-22, 16, -20);
    this.scene.add(this.fillLight);
  }

  _updateSkyAndIbl(hour, dayType) {
    const isSummer = dayType === 'summer_sunday';
    const dayPhase = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));
    const elevationDeg = 4 + dayPhase * (isSummer ? 52 : 28);
    // Keep sun angled diagonally behind/beside camera to sculpt facades without blinding glare
    const azimuthDeg = -135 + (hour / 24) * 75;

    const phi = THREE.MathUtils.degToRad(90 - elevationDeg);
    const theta = THREE.MathUtils.degToRad(azimuthDeg);
    this.sunVec.setFromSphericalCoords(1, phi, theta);

    const turbidity = isSummer ? 2.0 : 3.2;
    const rayleigh = dayPhase > 0.25 ? (isSummer ? 2.6 : 2.9) : 3.4;
    const mieCoeff = 0.0011;
    const mieG = 0.72;

    const u = this.iblSky.material.uniforms;
    u['turbidity'].value = turbidity;
    u['rayleigh'].value = rayleigh;
    u['mieCoefficient'].value = mieCoeff;
    u['mieDirectionalG'].value = mieG;
    u['sunPosition'].value.copy(this.sunVec);

    const golden = Math.max(0, 1 - Math.abs(dayPhase - 0.24) * 3.0);
    const isCyberDusk = hour >= 19 && hour <= 21;
    const topCol = isCyberDusk
      ? new THREE.Color(0x131138)
      : new THREE.Color(0x0c1a36).lerp(new THREE.Color(isSummer ? 0x1d5fb8 : 0x3b6fa8), Math.pow(dayPhase, 0.55));
    const horCol = isCyberDusk
      ? new THREE.Color(0x8e3b68).lerp(new THREE.Color(0xe6844b), 0.35)
      : new THREE.Color(0x1f3154)
        .lerp(new THREE.Color(isSummer ? 0xbfe2fd : 0xbdd5eb), Math.pow(dayPhase, 0.55))
        .lerp(new THREE.Color(0xf6b582), golden * 0.42);
    this.skyUniforms.topColor.value.copy(topCol);
    this.skyUniforms.horizonColor.value.copy(horCol);

    const iblKey = `${Math.round(hour)}_${dayType}`;
    if (this.pmrem && this.lastIblKey !== iblKey) {
      this.lastIblKey = iblKey;
      const rt = this.pmrem.fromScene(this.skyEnvScene, 0.04);
      if (this.envRT) {
        if (this.scene.environment === this.envRT.texture) this.scene.environment = null;
        this.envRT.dispose();
      }
      this.envRT = rt;
      this.savedEnvIntensity = 0.34 + dayPhase * 0.28;
      if (this.root.visible) {
        this.scene.environment = this.envRT.texture;
        this.scene.environmentIntensity = this.savedEnvIntensity;
      }
    }

    const fogCol = horCol.clone();
    const targetFog = this.scene.fog || this.savedFog;
    if (targetFog) {
      targetFog.color.copy(fogCol);
      targetFog.density = isCyberDusk ? 0.0052 : 0.0036;
    }

    this.sunLight.position.copy(this.sunVec).multiplyScalar(42);
    this.sunLight.intensity = isCyberDusk ? 0.68 : 0.52 + dayPhase * (isSummer ? 1.85 : 1.25);
    this.sunLight.color.set(isCyberDusk ? 0xff9a76 : golden > 0.35 ? 0xffd7aa : 0xfff8eb);
    this.hemiLight.intensity = isCyberDusk ? 0.68 : 0.58 + dayPhase * 0.42;
    this.fillLight.color.set(isCyberDusk ? 0x67e8f9 : 0x93c5fd);
    this.fillLight.intensity = isCyberDusk ? 0.72 : 0.65;

    const nightFactor = isCyberDusk ? 1.0 : dayPhase < 0.28 ? Math.min(1, (0.28 - dayPhase) / 0.28) : 0;
    this.lastDayPhase = dayPhase;
    this.lastNightFactor = nightFactor;
    for (const lamp of this.lamps) {
      lamp.color.setRGB(1.85 * nightFactor + 0.55, 1.48 * nightFactor + 0.5, 0.72 * nightFactor + 0.38);
    }
    for (const cone of this.lampCones) {
      cone.visible = nightFactor > 0.15;
      if (cone.material.uniforms?.uOpacity) {
        cone.material.uniforms.uOpacity.value = nightFactor * 0.22;
      }
    }
    for (const pl of this.porchLights) {
      pl.emissiveIntensity = 0.2 + nightFactor * 1.7;
    }
    for (const gm of this.glassMats) {
      gm.emissiveIntensity = nightFactor * 1.15;
    }
  }

  _buildCloudsAndWindTurbines() {
    // Soft high-altitude cloud cards
    const cTex = this.texLib.getCloudTexture();
    const cloudCoords = [
      [-48, 36, -68, 28, 12],
      [-10, 42, -78, 36, 14],
      [38, 38, -72, 32, 12],
      [62, 35, -36, 26, 11],
      [-65, 34, -22, 24, 10],
    ];
    for (const [x, y, z, w, h] of cloudCoords) {
      const m = new THREE.MeshBasicMaterial({ map: cTex, transparent: true, opacity: 0.6, depthWrite: false });
      const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      card.position.set(x, y, z);
      card.userData = { baseX: x };
      this.scene.add(card);
      this.clouds.push(card);
    }

    // 3 Distant Wind Turbines on the hills (iconic energy transition backdrop!)
    const wtMat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.35, metalness: 0.15 });
    const wtSpecs = [
      [-34, 4.5, -52, 1.0],
      [-8, 6.2, -62, 1.15],
      [28, 4.2, -55, 0.95],
    ];
    for (const [x, y, z, sc] of wtSpecs) {
      const wt = new THREE.Group();
      wt.position.set(x, y, z);
      wt.scale.setScalar(sc);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 19, 12), wtMat);
      tower.position.y = 9.5;
      wt.add(tower);
      const nacelle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 2.3), wtMat);
      nacelle.position.set(0, 19.2, 0.25);
      wt.add(nacelle);
      const rotor = new THREE.Group();
      rotor.position.set(0, 19.2, 1.48);
      const hub = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 10).rotateX(Math.PI / 2), wtMat);
      rotor.add(hub);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7.6, 0.1), wtMat);
        blade.position.y = 3.9;
        const holder = new THREE.Group();
        holder.rotation.z = (b * Math.PI * 2) / 3;
        holder.add(blade);
        rotor.add(holder);
      }
      wt.add(rotor);
      this.root.add(wt);
      this.windRotors.push(rotor);
    }
  }

  _buildGroundAndRoad() {
    const earth = new THREE.Mesh(
      new THREE.PlaneGeometry(190, 140),
      new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 1.0 })
    );
    earth.rotation.x = -Math.PI / 2;
    earth.position.y = -2.25;
    this.root.add(earth);

    const grass = new THREE.Mesh(new THREE.PlaneGeometry(165, 110), this.grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    this.root.add(grass);
    this.teleportMeshes.push(grass);

    const hillMat = new THREE.MeshStandardMaterial({ color: 0x3a613f, roughness: 0.98 });
    const hills = [
      { x: -42, z: -56, r: 32, sy: 0.25 },
      { x: 6, z: -64, r: 38, sy: 0.3 },
      { x: 54, z: -52, r: 30, sy: 0.24 },
      { x: -48, z: 52, r: 28, sy: 0.2 },
      { x: 26, z: 54, r: 32, sy: 0.22 },
    ];
    for (const h of hills) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(h.r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillMat);
      m.scale.set(1.25, h.sy, 0.85);
      m.position.set(h.x, -0.4, h.z);
      this.root.add(m);
    }

    const road = new THREE.Mesh(new THREE.BoxGeometry(78, 0.12, 6.2), this.roadMat);
    road.position.set(0, 0.04, 0);
    road.receiveShadow = true;
    this.root.add(road);
    this.teleportMeshes.push(road);

    const markMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.8 });
    for (const sz of [-2.85, 2.85]) {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(76, 0.11), markMat);
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(0, 0.11, sz);
      this.root.add(edge);
    }
    for (let x = -34; x <= 34; x += 4.2) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.14), markMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.11, 0);
      this.root.add(m);
    }

    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(78, 0.2, 0.22), this.curbMat);
      curb.position.set(0, 0.1, side * 3.16);
      curb.receiveShadow = true;
      this.root.add(curb);

      const sw = new THREE.Mesh(new THREE.BoxGeometry(78, 0.16, 2.0), this.sidewalkMat);
      sw.position.set(0, 0.08, side * 4.25);
      sw.receiveShadow = true;
      this.root.add(sw);
      this.teleportMeshes.push(sw);
    }
  }

  _buildUndergroundUtilities() {
    this.undergroundGroup = new THREE.Group();
    this.root.add(this.undergroundGroup);

    const trench = new THREE.Mesh(new THREE.BoxGeometry(54, 0.14, 4.0), this.trenchWallMat);
    trench.position.set(-1, -1.42, 0);
    this.undergroundGroup.add(trench);

    const segDefs = [
      { id: 'line_1', x1: -25.0, x2: -8.0, z: -0.5 },
      { id: 'line_2', x1: -8.0, x2: 6.0, z: -0.5 },
      { id: 'line_3', x1: 6.0, x2: 20.5, z: -0.5 },
    ];
    for (const seg of segDefs) {
      const len = seg.x2 - seg.x1;
      const geo = new THREE.CylinderGeometry(0.15, 0.15, len, 14);
      geo.rotateZ(Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.2, 1.05, 0.45),
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((seg.x1 + seg.x2) / 2, -0.78, seg.z);
      mesh.userData = { targetType: 'line', targetId: seg.id };
      this.undergroundGroup.add(mesh);
      this.interactables.push(mesh);

      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(
          new THREE.SphereGeometry(0.19, 12, 12),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.4, 1.7), toneMapped: false })
        );
        p.position.set(seg.x1 + (i / 4) * len, -0.78, seg.z);
        this.undergroundGroup.add(p);
        this.flowParticles.push({ mesh: p, segId: seg.id, t: i / 4, x1: seg.x1, x2: seg.x2, z: seg.z, dir: 1, speed: 0.25 });
      }
      this.lineObjects.set(seg.id, { mesh, mat, seg });
    }

    const riserMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, emissiveIntensity: 0.45 });
    const riserTrafo = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.35, 10), riserMat);
    riserTrafo.position.set(-25, -0.2, -0.5);
    this.undergroundGroup.add(riserTrafo);

    this.serviceDrops = new Map();
    for (const h of this.houseLayoutBase) {
      const zStart = -0.5;
      const zEnd = h.z - h.side * (h.d * 0.42);
      const len = Math.abs(zEnd - zStart);
      const drop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, len, 8),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x075985, emissiveIntensity: 0.4 })
      );
      drop.rotation.x = Math.PI / 2;
      drop.position.set(h.x, -0.82, (zStart + zEnd) / 2);
      this.undergroundGroup.add(drop);
      this.serviceDrops.set(h.id, drop);
    }

    const heatSup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 50, 12).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.35 })
    );
    heatSup.position.set(-1, -1.02, 0.72);
    this.undergroundGroup.add(heatSup);

    const heatRet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 50, 12).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1e3a8a, emissiveIntensity: 0.35 })
    );
    heatRet.position.set(-1, -1.02, 1.05);
    this.undergroundGroup.add(heatRet);

    const gasPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 50, 12).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0x854d0e, emissiveIntensity: 0.3 })
    );
    gasPipe.position.set(-1, -0.96, -1.25);
    this.undergroundGroup.add(gasPipe);
  }

  _buildSubstationAndCabinet() {
    this.trafoGroup = new THREE.Group();
    this.trafoGroup.position.set(-25, 0, -6.2);
    this.root.add(this.trafoGroup);

    const plaster = this.texLib.getPlaster(0xd8dde3, 9, 2, 1.5);
    const wallMat = new THREE.MeshStandardMaterial({ map: plaster.map, normalMap: plaster.normalMap, normalScale: new THREE.Vector2(0.7, 0.7), roughnessMap: plaster.roughnessMap, roughness: 0.88 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.62 });
    const louverMat = new THREE.MeshStandardMaterial({ map: this.texLib.getLouver(), roughness: 0.5, metalness: 0.45 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 4.6), floorMat);
    floor.position.y = 0.11;
    floor.receiveShadow = true;
    this.trafoGroup.add(floor);
    this.teleportMeshes.push(floor);

    const innerLight = new THREE.PointLight(0xeef6ff, 2.0, 9, 1.6);
    innerLight.position.set(0, 2.8, 0);
    this.trafoGroup.add(innerLight);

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

    for (const sx of [-1, 1]) {
      const vent = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), louverMat);
      vent.position.set(sx * 2.91, 1.9, 0);
      vent.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.trafoGroup.add(vent);
    }

    const fL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.3, 0.24), wallMat);
    fL.position.set(-2.32, 1.75, 2.18);
    this.trafoGroup.add(fL);
    const fR = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.3, 0.24), wallMat);
    fR.position.set(2.32, 1.75, 2.18);
    this.trafoGroup.add(fR);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.65, 0.24), wallMat);
    lintel.position.set(0, 3.08, 2.18);
    this.trafoGroup.add(lintel);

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

    const warnSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.45),
      new THREE.MeshBasicMaterial({ map: makeHvWarningTexture(), transparent: true })
    );
    warnSign.position.set(-2.32, 2.05, 2.32);
    this.trafoGroup.add(warnSign);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.28, 5.15), roofMat);
    roof.position.set(0, 3.52, 0);
    roof.castShadow = true;
    this.trafoGroup.add(roof);

    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(5.0, 0.12).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    stripe.position.set(0, 0.23, 0.55);
    this.trafoGroup.add(stripe);

    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.65, 1.28),
      new THREE.MeshPhysicalMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.32, clearcoat: 0.35 })
    );
    tank.position.set(-0.65, 1.05, -0.5);
    tank.castShadow = true;
    this.trafoGroup.add(tank);

    for (let i = -3; i <= 3; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 1.38, 1.56),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 })
      );
      fin.position.set(-0.65 + i * 0.23, 1.05, -0.5);
      this.trafoGroup.add(fin);
    }

    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 1.45, 16).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.28 })
    );
    drum.position.set(-0.65, 2.38, -0.82);
    this.trafoGroup.add(drum);

    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9, roughness: 0.18 });
    for (let i = -1; i <= 1; i++) {
      const ins = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 0.52, 12),
        new THREE.MeshPhysicalMaterial({ color: 0x991b1b, roughness: 0.2, clearcoat: 0.8 })
      );
      ins.position.set(-0.65 + i * 0.48, 2.1, -0.32);
      this.trafoGroup.add(ins);
      const bus = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.0), copperMat);
      bus.position.set(-0.65 + i * 0.48, 2.38, 0.1);
      this.trafoGroup.add(bus);
    }

    const rontBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.98, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.45, roughness: 0.4 })
    );
    rontBox.position.set(1.55, 1.2, -1.15);
    this.trafoGroup.add(rontBox);

    this.rontLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x64748b, toneMapped: false })
    );
    this.rontLed.position.set(1.55, 1.82, -0.86);
    this.trafoGroup.add(this.rontLed);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.68),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('TRAFOSTATION · rONT', '#0f172a', '#fde047', 400, 86, 26) })
    );
    sign.position.set(0, 3.08, 2.32);
    this.trafoGroup.add(sign);

    const beaconMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.2, 1.15, 0.45),
      toneMapped: false,
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.36, 14), beaconMat);
    beacon.position.set(2.3, 3.85, 1.8);
    this.trafoGroup.add(beacon);
    this.trafoBeaconMat = beaconMat;
    this.warnBeacons.push({ mat: beaconMat, status: 'ok' });

    const trafoHit = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.6, 4.6), new THREE.MeshBasicMaterial({ visible: false }));
    trafoHit.position.set(0, 1.8, 0);
    trafoHit.userData = { targetType: 'trafo', targetId: 'trafo_1' };
    this.trafoGroup.add(trafoHit);
    this.interactables.push(trafoHit);

    // Cable distribution cabinet (KVS)
    const kvs = new THREE.Group();
    kvs.position.set(-8, 0, -4.4);
    const kvsBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.4, 0.56),
      new THREE.MeshStandardMaterial({ color: 0xa1a8b3, metalness: 0.4, roughness: 0.45 })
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

    const pav = this.texLib.getPaving(4, 3);
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.14, 4.8),
      new THREE.MeshStandardMaterial({ map: pav.map, normalMap: pav.normalMap, roughness: 0.88 })
    );
    pad.position.y = 0.07;
    pad.receiveShadow = true;
    this.chargerGroup.add(pad);

    const lineMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const bx of [-3.0, 0, 3.0]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 3.6).rotateX(-Math.PI / 2), lineMat);
      strip.position.set(bx, 0.15, 0.45);
      this.chargerGroup.add(strip);
    }

    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.95, 0.46),
      new THREE.MeshPhysicalMaterial({ color: 0x0284c7, metalness: 0.35, roughness: 0.25, clearcoat: 0.8 })
    );
    pillar.position.set(0, 1.05, -1.55);
    pillar.castShadow = true;
    pillar.userData = { targetType: 'charger', targetId: 'charger_pub_1' };
    this.chargerGroup.add(pillar);
    this.interactables.push(pillar);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.12, 2.3),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.32 })
    );
    roof.position.set(0, 2.85, -1.1);
    roof.castShadow = true;
    this.chargerGroup.add(roof);
    for (const sx of [-2.4, 2.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.85, 8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65 }));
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

  /**
   * Aerodynamically sculpted clearcoat car (ExtrudeGeometry silhouette + 5-spoke alloy rims + LED light bars).
   */
  _createCarMesh(type = 'ice') {
    const g = new THREE.Group();
    const isEv = type === 'ev';
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: isEv ? 0xdbeafe : 0x454f5e,
      metalness: 0.62,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x111827,
      metalness: 0.25,
      roughness: 0.06,
      clearcoat: 1.0,
    });

    // Side profile extruded across car width
    const prof = new THREE.Shape();
    prof.moveTo(-1.95, 0.26);
    prof.lineTo(1.92, 0.26);
    prof.lineTo(1.98, 0.52);
    prof.lineTo(1.62, 0.72);
    prof.lineTo(0.88, 0.78);
    prof.lineTo(0.32, 1.24);
    prof.lineTo(-0.88, 1.24);
    prof.lineTo(-1.55, 0.82);
    prof.lineTo(-1.92, 0.72);
    prof.closePath();

    const carGeo = new THREE.ExtrudeGeometry(prof, { depth: 1.72, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 2 });
    carGeo.rotateY(Math.PI / 2);
    carGeo.translate(-0.86, 0, 0);
    const body = new THREE.Mesh(carGeo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Greenhouse tinted glass wraps
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.68), glassMat);
    wind.position.set(0, 1.03, 0.63);
    wind.rotation.x = -0.82;
    g.add(wind);

    const rearW = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.62), glassMat);
    rearW.position.set(0, 1.05, -1.24);
    rearW.rotation.x = Math.PI + 0.92;
    g.add(rearW);

    for (const sx of [-0.93, 0.93]) {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.34), glassMat);
      sw.position.set(sx, 1.03, -0.28);
      sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(sw);
    }

    // Wheels with 5-spoke alloy rims & brake discs
    const tireGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.25, 18).rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92 });
    const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.27, 14).rotateZ(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.2 });
    for (const [wx, wz] of [[-0.88, 1.2], [0.88, 1.2], [-0.88, -1.22], [0.88, -1.22]]) {
      const w = new THREE.Mesh(tireGeo, tireMat);
      w.position.set(wx, 0.33, wz);
      g.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.set(wx, 0.33, wz);
      g.add(r);
    }

    // HDR LED light bars (bloom softly at dusk)
    const hlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.5, 1.7), toneMapped: false });
    const tlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.15, 0.15), toneMapped: false });
    const frontBar = new THREE.Mesh(new THREE.BoxGeometry(isEv ? 1.56 : 0.95, 0.075, 0.05), hlMat);
    frontBar.position.set(0, 0.62, 2.02);
    g.add(frontBar);
    const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.075, 0.05), tlMat);
    rearBar.position.set(0, 0.66, -1.96);
    g.add(rearBar);

    if (isEv) {
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.15, 0.04), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      badge.position.set(0, 0.41, 2.02);
      g.add(badge);
    } else {
      const grill = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.22, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x1e242d, metalness: 0.72, roughness: 0.3 })
      );
      grill.position.set(0, 0.45, 2.02);
      g.add(grill);
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10).rotateX(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 })
      );
      pipe.position.set(-0.5, 0.26, -2.02);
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

  /**
   * Botanical multi-branched trees with layered natural foliage clusters & subtle wind sway.
   */
  _buildTreesAndLamps() {
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x543825, roughness: 0.96 });
    const leafShades = [0x2d6632, 0x3b7f3e, 0x245529, 0x489144];
    const treeSpecs = [
      [-23.5, 10.2, 1.18],
      [-9.2, 10.4, 1.02],
      [5.4, -10.5, 1.14],
      [20.2, 10.2, 1.06],
      [-9.0, -11.0, 0.96],
      [23.2, -10.8, 1.1],
      [-28.5, -1.0, 1.24],
      [27.5, 7.5, 1.16],
      [-27.5, 14.5, 1.26],
      [4.5, 14.0, 1.12],
    ];
    treeSpecs.forEach(([x, z, scale], idx) => {
      const tr = new THREE.Group();
      tr.position.set(x, 0, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.3 * scale, 2.5 * scale, 8), barkMat);
      trunk.position.y = 1.25 * scale;
      trunk.castShadow = true;
      tr.add(trunk);

      // Branch stubs for realistic silhouette
      for (let b = 0; b < 3; b++) {
        const ang = (b * Math.PI * 2) / 3 + idx * 0.4;
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.1 * scale, 1.25 * scale, 6), barkMat);
        br.position.set(Math.cos(ang) * 0.38 * scale, 2.3 * scale, Math.sin(ang) * 0.38 * scale);
        br.rotation.z = -Math.cos(ang) * 0.55;
        br.rotation.x = Math.sin(ang) * 0.55;
        tr.add(br);
      }

      const canopy = new THREE.Group();
      canopy.position.y = 3.0 * scale;
      const offsets = [
        [0, 0.25, 0, 1.38],
        [-0.85, -0.1, 0.45, 0.96],
        [0.82, -0.05, -0.4, 1.02],
        [0.2, 0.92, 0.22, 0.94],
        [-0.45, 0.65, -0.58, 0.85],
        [0.5, 0.48, 0.68, 0.82],
        [0, -0.25, -0.78, 0.78],
      ];
      offsets.forEach(([ox, oy, oz, rad], ci) => {
        const mat = new THREE.MeshStandardMaterial({
          color: leafShades[(idx + ci) % leafShades.length],
          roughness: 0.9,
        });
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * scale, 1), mat);
        puff.position.set(ox * scale, oy * scale, oz * scale);
        puff.castShadow = true;
        canopy.add(puff);
      });
      tr.add(canopy);
      this.treeCrowns.push({ mesh: canopy, phase: idx * 1.1 });
      this.root.add(tr);
    });

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.3 });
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

      const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.92, 0.72), toneMapped: false });
      const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.42).rotateX(Math.PI / 2), bulbMat);
      bulb.position.set(lx, 5.07, 2.62);
      this.root.add(bulb);
      this.lamps.push(bulbMat);

      // Smooth vertically fading volumetric streetlight cone (cinematic Cyberpunk haze)
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.35, 5.05, 24, 1, true),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          uniforms: {
            uColor: { value: new THREE.Color(0xfde68a) },
            uOpacity: { value: 0.0 },
          },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
              float alpha = pow(vUv.y, 1.9) * (1.0 - smoothstep(0.92, 1.0, vUv.y)) * uOpacity;
              gl_FragColor = vec4(uColor, alpha);
            }
          `,
        })
      );
      cone.position.set(lx, 2.55, 2.62);
      cone.visible = false;
      this.root.add(cone);
      this.lampCones.push(cone);
    }
  }

  _buildSelectionRing() {
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(2.7, 3.12, 42).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.15, 1.7), toneMapped: false, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    this.selectionRing.position.y = 0.17;
    this.selectionRing.visible = false;
    this.root.add(this.selectionRing);
  }

  setBadgesVisible(flag) {
    for (const ho of this.houseObjects.values()) {
      if (ho.badge) ho.badge.visible = Boolean(flag);
    }
  }

  setRadarMode(enabled) {
    this.radarEnabled = Boolean(enabled);
    this.undergroundGroup.visible = this.radarEnabled;
    const op = this.radarEnabled ? [0.22, 0.26, 0.34, 0.32] : [1.0, 1.0, 1.0, 1.0];
    const dw = !this.radarEnabled;
    const mats = [this.roadMat, this.sidewalkMat, this.grassMat, this.curbMat];
    mats.forEach((m, i) => {
      m.transparent = this.radarEnabled;
      m.opacity = op[i];
      m.depthWrite = dw;
      m.needsUpdate = true;
    });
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

    this._updateSkyAndIbl(Number(state.hour ?? 14), state.day_type);
    this.lastTrafoLoad = snap.trafo?.load_pct ?? 40;

    this.rontLed.material.color.set(state.trafo.ront_enabled ? new THREE.Color(0.2, 1.1, 1.65) : new THREE.Color(0x475569));
    this.warnBeacons[0].status = snap.trafo.status;
    if (snap.trafo.status === 'warning') this.trafoBeaconMat.color.setRGB(1.5, 0.9, 0.1);
    else if (snap.trafo.status === 'ok') this.trafoBeaconMat.color.setRGB(0.2, 1.15, 0.45);

    let fanIdx = 0;
    for (const hCfg of state.houses) {
      const ho = this.houseObjects.get(hCfg.id);
      if (!ho) continue;
      ho.pvGroup.visible = hCfg.pv_kwp > 0;
      const panelMeshes = ho.pvGroup.children.filter((ch) => ch.isMesh && ch.geometry?.parameters?.depth > 1.0);
      const maxP = panelMeshes.length;
      const pvVisibleCount = hCfg.pv_kwp >= 20 ? maxP : hCfg.pv_kwp >= 10 ? Math.max(3, Math.floor(maxP * 0.6)) : 0;
      panelMeshes.forEach((p, idx) => { p.visible = idx < pvVisibleCount; });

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
      ho.wbLedMat.color.set(isEv ? new THREE.Color(0.2, 1.1, 1.7) : new THREE.Color(0.2, 1.15, 0.45));
    }

    this.pubEvMeshes.forEach((m, idx) => {
      m.visible = idx < state.public_charger.active_evs;
    });

    for (const [lid, lo] of this.lineObjects.entries()) {
      const ld = snap.lines[lid];
      if (!ld) continue;
      if (ld.status === 'critical') lo.mat.color.setRGB(1.85, 0.22, 0.22);
      else if (ld.status === 'warning') lo.mat.color.setRGB(1.55, 0.92, 0.1);
      else lo.mat.color.setRGB(0.2, 1.1, 0.45);
      const radScale = ld.cable_type === 'NAYY_4x240' ? 1.55 : 1.0;
      lo.mesh.scale.set(1, radScale, radScale);
      for (const fp of this.flowParticles) {
        if (fp.segId === lid) {
          fp.dir = ld.flow_direction === 'reverse' ? -1 : 1;
          fp.speed = Math.max(0.08, Math.min(0.65, (ld.load_pct / 100) * 0.48));
          fp.mesh.material.color.set(ld.flow_direction === 'reverse' ? new THREE.Color(1.7, 1.45, 0.3) : new THREE.Color(0.35, 1.4, 1.75));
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
    if (!this.root.visible) return;
    this.timeSec += dt;
    for (const fp of this.flowParticles) {
      fp.t = (fp.t + fp.dir * fp.speed * dt + 10) % 1;
      fp.mesh.position.x = fp.x1 + fp.t * (fp.x2 - fp.x1);
    }
    for (const f of this.fans) {
      if (f.active) f.mesh.rotation.z += dt * 7.5;
    }
    for (const r of this.windRotors) {
      r.rotation.z -= dt * 0.42;
    }
    for (const tc of this.treeCrowns) {
      tc.mesh.rotation.z = Math.sin(this.timeSec * 0.75 + tc.phase) * 0.014;
    }
    this.horizon?.update(dt, this.timeSec, this.lastDayPhase, this.lastNightFactor);
    this.wildlife?.update(dt, this.timeSec, this.lastDayPhase, this.lastNightFactor, this.lastTrafoLoad);
    for (const b of this.warnBeacons) {
      if (b.status === 'critical') {
        const p = 0.7 + 1.3 * (0.5 + 0.5 * Math.sin(this.timeSec * 8.0));
        b.mat.color.setRGB(p * 1.45, 0.16, 0.16);
      }
    }
    if (this.portalRings) {
      for (const pr of this.portalRings) {
        const pulse = 0.22 + 0.14 * Math.sin(this.timeSec * 3.0 + pr.phase);
        pr.core.material.opacity = pulse;
      }
    }
    if (this.selectionRing.visible) {
      this.selectionRing.material.opacity = 0.45 + 0.3 * Math.sin(this.timeSec * 4.0);
    }
  }
}
