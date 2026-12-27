import * as THREE from 'three';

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
 * High-DPI (512x352) smart-grid virtual meter steles for K1–K4 with smooth
 * lagging analog gauges and HDR-blooming DIN EN 50160 status beacons.
 */
export class MeterNodes {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.nodes = new Map();

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.28 });

    for (const [id, pos] of Object.entries(NODE_POSITIONS)) {
      const holder = new THREE.Group();
      holder.position.set(pos[0], pos[1], pos[2]);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 12), poleMat);
      base.position.y = 0.07;
      holder.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 2.35, 10), poleMat);
      pole.position.y = 1.22;
      holder.add(pole);

      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 352;
      const ctx = canvas.getContext('2d');
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;

      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(2.55, 1.75),
        new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
      );
      board.position.set(0, 3.05, 0);
      holder.add(board);

      const lampMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.2, 1.15, 0.45),
        toneMapped: false,
      });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), lampMat);
      lamp.position.set(0, 4.12, 0);
      holder.add(lamp);

      this.group.add(holder);
      this.nodes.set(id, {
        id,
        holder,
        board,
        canvas,
        ctx,
        texture,
        lampMat,
        data: null,
        displayLoadPct: 0,
        targetLoadPct: 0,
        lang: 'de',
        blink: 0,
      });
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
        ? new THREE.Color(1.8, 0.25, 0.25)
        : n.status === 'warning'
          ? new THREE.Color(1.5, 0.95, 0.1)
          : new THREE.Color(0.18, 1.18, 0.48);
      entry.lampMat.color.copy(col);
      this._redraw(entry);
    }
  }

  _redraw(entry) {
    const n = entry.data;
    if (!n) return;
    const { ctx, canvas } = entry;
    const w = canvas.width;
    const h = canvas.height;
    const col = statusHex(n.status);

    ctx.clearRect(0, 0, w, h);
    // Rounded glass panel
    ctx.fillStyle = 'rgba(10, 17, 30, 0.94)';
    ctx.beginPath();
    ctx.roundRect(6, 6, w - 12, h - 12, 22);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(entry.lang === 'en' ? n.label_en : n.label_de, 28, 56);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText(`${n.voltage_v.toFixed(1)} V`, 28, 134);

    ctx.fillStyle = Math.abs(n.delta_u_pct) >= 6 ? col : '#bae6fd';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`ΔU ${n.delta_u_pct >= 0 ? '+' : ''}${n.delta_u_pct.toFixed(2)} %`, 28, 188);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '30px system-ui, sans-serif';
    ctx.fillText(`${n.current_a.toFixed(0)} A  ·  ${n.power_kw.toFixed(0)} kW`, 28, 248);
    ctx.fillText(`Load: ${entry.displayLoadPct.toFixed(0)} %  [${n.status.toUpperCase()}]`, 28, 298);

    // Smooth analog arc gauge
    const gx = 418;
    const gy = 236;
    const gr = 68;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, Math.PI, 0, false);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 16;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(gx, gy, gr, Math.PI, Math.PI + Math.min(1, entry.displayLoadPct / 120) * Math.PI, false);
    ctx.strokeStyle = col;
    ctx.lineWidth = 16;
    ctx.stroke();

    const angle = Math.PI + Math.min(1.08, entry.displayLoadPct / 120) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(angle) * (gr - 10), gy + Math.sin(angle) * (gr - 10));
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.stroke();

    entry.texture.needsUpdate = true;
  }

  tick(dt, camera) {
    for (const entry of this.nodes.values()) {
      if (camera) {
        const camPos = new THREE.Vector3();
        camera.getWorldPosition(camPos);
        entry.board.lookAt(camPos.x, entry.board.getWorldPosition(new THREE.Vector3()).y, camPos.z);
      }
      if (Math.abs(entry.displayLoadPct - entry.targetLoadPct) > 0.2) {
        entry.displayLoadPct += (entry.targetLoadPct - entry.displayLoadPct) * Math.min(1, dt * 4.5);
        this._redraw(entry);
      }
      if (entry.data?.status === 'critical') {
        entry.blink += dt;
        const pulse = 0.7 + 1.3 * (0.5 + 0.5 * Math.sin(entry.blink * 9));
        entry.lampMat.color.setRGB(pulse * 1.4, 0.16, 0.16);
      }
    }
  }
}
