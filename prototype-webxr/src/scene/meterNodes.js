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
 * 3D virtual meter pillars for nodes K1–K4 with smooth lagging analog gauges
 * and blinking DIN EN 50160 status beacons.
 */
export class MeterNodes {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.nodes = new Map();

    for (const [id, pos] of Object.entries(NODE_POSITIONS)) {
      const holder = new THREE.Group();
      holder.position.set(pos[0], pos[1], pos[2]);

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 2.3, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55 })
      );
      pole.position.y = 1.15;
      holder.add(pole);

      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 220;
      const ctx = canvas.getContext('2d');
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;

      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 1.78),
        new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
      );
      board.position.set(0, 3.05, 0);
      holder.add(board);

      const lampMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 0.85,
      });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), lampMat);
      lamp.position.set(0, 4.18, 0);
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
      const color = new THREE.Color(statusHex(n.status));
      entry.lampMat.color.copy(color);
      entry.lampMat.emissive.copy(color);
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

    ctx.fillStyle = 'rgba(11, 18, 32, 0.94)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = col;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    ctx.fillStyle = col;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(entry.lang === 'en' ? n.label_en : n.label_de, 16, 36);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`${n.voltage_v.toFixed(1)} V`, 16, 84);

    ctx.fillStyle = Math.abs(n.delta_u_pct) >= 6 ? col : '#bae6fd';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`ΔU ${n.delta_u_pct >= 0 ? '+' : ''}${n.delta_u_pct.toFixed(2)} %`, 16, 118);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`${n.current_a.toFixed(0)} A  ·  ${n.power_kw.toFixed(0)} kW`, 16, 152);
    ctx.fillText(`Load: ${entry.displayLoadPct.toFixed(0)} %  [${n.status.toUpperCase()}]`, 16, 184);

    // Analog gauge needle on right side (smoothly damped)
    const gx = 262;
    const gy = 148;
    const gr = 42;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, Math.PI, 0, false);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(gx, gy, gr, Math.PI, Math.PI + Math.min(1, entry.displayLoadPct / 120) * Math.PI, false);
    ctx.strokeStyle = col;
    ctx.lineWidth = 10;
    ctx.stroke();

    const angle = Math.PI + Math.min(1.08, entry.displayLoadPct / 120) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(angle) * (gr - 6), gy + Math.sin(angle) * (gr - 6));
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.stroke();

    entry.texture.needsUpdate = true;
  }

  tick(dt, camera) {
    for (const entry of this.nodes.values()) {
      // Billboard faces active camera (both Desktop & Quest 3 HMD)
      if (camera) {
        const camPos = new THREE.Vector3();
        camera.getWorldPosition(camPos);
        entry.board.lookAt(camPos.x, entry.board.getWorldPosition(new THREE.Vector3()).y, camPos.z);
      }

      // Smooth lagging gauge needle
      if (Math.abs(entry.displayLoadPct - entry.targetLoadPct) > 0.2) {
        entry.displayLoadPct += (entry.targetLoadPct - entry.displayLoadPct) * Math.min(1, dt * 4.5);
        this._redraw(entry);
      }

      if (entry.data?.status === 'critical') {
        entry.blink += dt;
        entry.lampMat.emissiveIntensity = 0.4 + 1.1 * (0.5 + 0.5 * Math.sin(entry.blink * 9));
      } else {
        entry.lampMat.emissiveIntensity = 0.7;
      }
    }
  }
}
