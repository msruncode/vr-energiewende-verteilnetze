import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

const NODE_POSITIONS = {
  K1: [-21.5, 0, -3.5],
  K2: [-8.0, 0, -3.5],
  K3: [6.0, 0, -3.5],
  K4: [20.5, 0, -2.5],
};

function statusHex(status) {
  if (status === 'critical') return '#ef4444';
  if (status === 'warning') return '#f59e0b';
  return '#22c55e';
}

/**
 * Dual-mode Smart-Grid Meter Steles (K1–K4):
 * - Desktop: Crisp native HTML/Inline-SVG CSS2DObject (100% immune to Firefox canvas blockers!)
 * - Meta Quest 3 VR: Physical 3D pole + LED bar + analog needle + CanvasTexture VR board
 */
export class MeterNodes {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.nodes = new Map();
    this.group.visible = true;
    this.cssVisible = true;
    this.worldVisible = true;

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.28 });

    for (const [id, pos] of Object.entries(NODE_POSITIONS)) {
      const holder = new THREE.Group();
      holder.position.set(pos[0], pos[1], pos[2]);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 12), poleMat);
      base.position.y = 0.07;
      holder.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 2.35, 10), poleMat);
      pole.position.y = 1.22;
      holder.add(pole);

      // Physical 3D vertical load bar on the mast itself
      const barMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.1, 0.45), toneMapped: false });
      const barMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.2, 0.09), barMat);
      barMesh.position.set(0, 1.0, 0.11);
      holder.add(barMesh);

      // Blinking HDR beacon on top
      const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.15, 0.45), toneMapped: false });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), lampMat);
      lamp.position.set(0, 2.55, 0);
      holder.add(lamp);

      // Desktop HTML/SVG CSS2D label (never turns black in Firefox!)
      const el = document.createElement('div');
      el.className = 'meter-tag ok';
      const cssLabel = new CSS2DObject(el);
      cssLabel.position.set(0, 3.35, 0);
      holder.add(cssLabel);

      // Quest 3 VR fallback 3D board (only visible while presenting in WebXR!)
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 352;
      const ctx = canvas.getContext('2d');
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const vrBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(2.55, 1.75),
        new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
      );
      vrBoard.position.set(0, 3.25, 0);
      vrBoard.visible = false;
      holder.add(vrBoard);

      this.group.add(holder);
      this.nodes.set(id, {
        id,
        holder,
        el,
        cssLabel,
        vrBoard,
        barMesh,
        barMat,
        lampMat,
        canvas,
        ctx,
        texture,
        data: null,
        displayLoadPct: 0,
        targetLoadPct: 0,
        lang: 'de',
        blink: 0,
      });
    }
  }

  setVisible(flag) {
    this.worldVisible = Boolean(flag);
    this.group.visible = this.worldVisible;
    for (const entry of this.nodes.values()) {
      const show = this.worldVisible && this.cssVisible;
      entry.cssLabel.visible = show;
      entry.el.style.display = show ? '' : 'none';
    }
  }

  setLabelsVisible(flag) {
    this.cssVisible = Boolean(flag);
    for (const entry of this.nodes.values()) {
      const show = this.worldVisible && this.cssVisible;
      entry.cssLabel.visible = show;
      entry.el.style.display = show ? '' : 'none';
    }
  }

  applySnapshot(sim, lang = 'de') {
    if (!sim || !sim.snapshot) return;
    for (const [id, entry] of this.nodes.entries()) {
      const n = sim.snapshot.nodes[id];
      if (!n) continue;
      entry.data = n;
      entry.lang = lang;
      entry.targetLoadPct = Math.max(0, Math.min(130, Number(n.load_pct || 0)));

      const col = n.status === 'critical'
        ? new THREE.Color(1.85, 0.22, 0.22)
        : n.status === 'warning'
          ? new THREE.Color(1.55, 0.92, 0.1)
          : new THREE.Color(0.18, 1.18, 0.48);
      entry.lampMat.color.copy(col);
      entry.barMat.color.copy(col);
      const scaleY = Math.max(0.12, Math.min(1.3, entry.targetLoadPct / 100));
      entry.barMesh.scale.y = scaleY;
      entry.barMesh.position.y = 0.42 + scaleY * 0.6;

      this._renderCssLabel(entry);
      this._redrawVrCanvas(entry);
    }
  }

  _renderCssLabel(entry) {
    const n = entry.data;
    if (!n) return;
    const col = statusHex(n.status);
    const pct = Math.max(0, Math.min(120, Number(n.load_pct || 0)));
    const angle = Math.PI + (pct / 120) * Math.PI;
    const nx = 26 + Math.cos(angle) * 18;
    const ny = 28 + Math.sin(angle) * 18;
    const label = entry.lang === 'en' ? n.label_en : n.label_de;
    const duStr = `${n.delta_u_pct >= 0 ? '+' : ''}${n.delta_u_pct.toFixed(1)}%`;

    entry.el.className = `meter-tag ${n.status}`;
    entry.el.innerHTML = `
      <div class="mt-head" style="color:${col}">${label}</div>
      <div class="mt-row">
        <div>
          <div class="mt-volt">${n.voltage_v.toFixed(1)} V</div>
          <div class="mt-sub">ΔU ${duStr} · ${n.load_pct.toFixed(0)}%</div>
        </div>
        <svg class="mt-gauge" viewBox="0 0 52 34" aria-hidden="true">
          <path d="M 6 28 A 20 20 0 0 1 46 28" fill="none" stroke="#334155" stroke-width="5" stroke-linecap="round"/>
          <line x1="26" y1="28" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${col}" stroke-width="2.8" stroke-linecap="round"/>
          <circle cx="26" cy="28" r="3" fill="#f8fafc"/>
        </svg>
      </div>
    `;
  }

  _redrawVrCanvas(entry) {
    const n = entry.data;
    if (!n || !entry.ctx) return;
    const { ctx, canvas } = entry;
    const w = canvas.width;
    const h = canvas.height;
    const col = statusHex(n.status);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(10, 17, 30, 0.94)';
    ctx.fillRect(6, 6, w - 12, h - 12);
    ctx.strokeStyle = col;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = col;
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.fillText(entry.lang === 'en' ? n.label_en : n.label_de, 26, 56);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText(`${n.voltage_v.toFixed(1)} V`, 26, 134);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`ΔU ${n.delta_u_pct >= 0 ? '+' : ''}${n.delta_u_pct.toFixed(2)} % · ${n.load_pct.toFixed(0)} %`, 26, 198);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '30px system-ui, sans-serif';
    ctx.fillText(`${n.current_a.toFixed(0)} A · ${n.power_kw.toFixed(0)} kW [${n.status.toUpperCase()}]`, 26, 266);
    entry.texture.needsUpdate = true;
  }

  tick(dt, camera, isPresentingVr = false) {
    if (!this.worldVisible) return;
    for (const entry of this.nodes.values()) {
      entry.vrBoard.visible = isPresentingVr;
      const showCss = this.worldVisible && !isPresentingVr && this.cssVisible;
      entry.cssLabel.visible = showCss;
      entry.el.style.display = showCss ? '' : 'none';

      if (isPresentingVr && camera) {
        const camPos = new THREE.Vector3();
        camera.getWorldPosition(camPos);
        entry.vrBoard.lookAt(camPos.x, entry.vrBoard.getWorldPosition(new THREE.Vector3()).y, camPos.z);
      }

      if (entry.data?.status === 'critical') {
        entry.blink += dt;
        const pulse = 0.7 + 1.35 * (0.5 + 0.5 * Math.sin(entry.blink * 9));
        entry.lampMat.color.setRGB(pulse * 1.45, 0.16, 0.16);
      }
    }
  }
}
