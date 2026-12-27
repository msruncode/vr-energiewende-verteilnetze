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

function makeCanvas(w = 512, h = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, isColor = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function clamp255(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/**
 * 2026-grade 512x512 procedural PBR texture library (map + bumpMap + roughnessMap).
 * Zero external asset downloads, MIT-clean, fast load, Meta Quest 3 friendly.
 */
export class TextureLibrary {
  constructor() {
    this.cache = new Map();
  }

  _get(key, builder) {
    if (!this.cache.has(key)) {
      this.cache.set(key, builder());
    }
    return this.cache.get(key);
  }

  getPlaster(hexColor, grain = 11, repeatX = 2, repeatY = 2) {
    return this._get(`plaster_${hexColor}_${grain}_${repeatX}_${repeatY}`, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const b = makeCanvas(sz, sz);
      const bctx = b.getContext('2d');
      const rm = makeCanvas(sz, sz);
      const rctx = rm.getContext('2d');

      const [r, g, bl] = hexToRgb(hexColor);
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(0, 0, sz, sz);
      bctx.fillStyle = 'rgb(128,128,128)';
      bctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = 'rgb(218,218,218)';
      rctx.fillRect(0, 0, sz, sz);

      const rand = mulberry32(r * 97 + g * 31 + bl * 13);
      for (let i = 0; i < 16000; i++) {
        const x = rand() * sz;
        const y = rand() * sz;
        const d = 1 + rand() * 3.5;
        const delta = (rand() - 0.5) * grain * 2.1;
        ctx.fillStyle = `rgba(${clamp255(r + delta)},${clamp255(g + delta)},${clamp255(bl + delta)},0.34)`;
        ctx.fillRect(x, y, d, d);
        const bv = clamp255(128 + delta * 3.5);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(x, y, d, d);
        const rv = clamp255(212 + (rand() - 0.5) * 38);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(x, y, d, d);
      }

      // Soft troweling & subtle weathering variation
      for (let i = 0; i < 42; i++) {
        const x = rand() * sz;
        const y = rand() * sz;
        const rad = 36 + rand() * 78;
        const grad = ctx.createRadialGradient(x, y, 4, x, y, rad);
        const tone = rand() > 0.5 ? 255 : 18;
        grad.addColorStop(0, `rgba(${tone},${tone},${tone},0.032)`);
        grad.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, sz, sz);
      }

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        bumpMap: finalizeTexture(b, { repeatX, repeatY, isColor: false }),
        roughnessMap: finalizeTexture(rm, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getBrick(brickHex = 0x8f3f2f, mortarHex = 0xc9c2b6, repeatX = 2.6, repeatY = 2.6) {
    return this._get(`brick_${brickHex}_${mortarHex}_${repeatX}_${repeatY}`, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const b = makeCanvas(sz, sz);
      const bctx = b.getContext('2d');
      const rm = makeCanvas(sz, sz);
      const rctx = rm.getContext('2d');

      const [mr, mg, mb] = hexToRgb(mortarHex);
      const [br, bg, bb] = hexToRgb(brickHex);

      ctx.fillStyle = `rgb(${mr},${mg},${mb})`;
      ctx.fillRect(0, 0, sz, sz);
      bctx.fillStyle = 'rgb(42,42,42)';
      bctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = 'rgb(245,245,245)';
      rctx.fillRect(0, 0, sz, sz);

      const rows = 16;
      const cols = 5;
      const rh = sz / rows;
      const cw = sz / cols;
      const gap = 5;
      const rand = mulberry32(4211);

      for (let ry = 0; ry < rows; ry++) {
        const offset = ry % 2 === 0 ? 0 : cw / 2;
        for (let cx = -1; cx <= cols; cx++) {
          const x = cx * cw + offset + gap * 0.5;
          const y = ry * rh + gap * 0.5;
          const bw = cw - gap;
          const bh = rh - gap;
          const shift = (rand() - 0.5) * 42;
          const warm = (rand() - 0.5) * 18;
          const dark = rand() < 0.14 ? -28 : 0; // burnt clinker accents
          const rr = clamp255(br + shift + warm + dark);
          const gg = clamp255(bg + shift * 0.65 + dark * 0.8);
          const bb2 = clamp255(bb + shift * 0.5 + dark * 0.7);
          ctx.fillStyle = `rgb(${rr},${gg},${bb2})`;
          ctx.fillRect(x, y, bw, bh);

          // Kiln speckle & edge shade
          for (let s = 0; s < 14; s++) {
            const sx = x + rand() * bw;
            const sy = y + rand() * bh;
            ctx.fillStyle = rand() > 0.5 ? 'rgba(255,235,215,0.08)' : 'rgba(20,8,5,0.16)';
            ctx.fillRect(sx, sy, 2 + rand() * 5, 1.5 + rand() * 3);
          }
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.fillRect(x, y + bh - 3, bw, 3);
          ctx.fillStyle = 'rgba(255,240,225,0.09)';
          ctx.fillRect(x, y, bw, 2.5);

          const bv = clamp255(180 + (rand() - 0.5) * 55);
          bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bctx.fillRect(x, y, bw, bh);

          const rv = clamp255(180 + (rand() - 0.5) * 50 + (dark ? -30 : 0));
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.fillRect(x, y, bw, bh);
        }
      }

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        bumpMap: finalizeTexture(b, { repeatX, repeatY, isColor: false }),
        roughnessMap: finalizeTexture(rm, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getRoofTiles(tileHex = 0x3b424d, repeatX = 5, repeatY = 3.5) {
    return this._get(`roof_${tileHex}_${repeatX}_${repeatY}`, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const b = makeCanvas(sz, sz);
      const bctx = b.getContext('2d');
      const rm = makeCanvas(sz, sz);
      const rctx = rm.getContext('2d');

      const [r, g, bl] = hexToRgb(tileHex);
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(0, 0, sz, sz);
      bctx.fillStyle = 'rgb(110,110,110)';
      bctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = 'rgb(160,160,160)';
      rctx.fillRect(0, 0, sz, sz);

      const rows = 10;
      const cols = 12;
      const rh = sz / rows;
      const cw = sz / cols;
      const rand = mulberry32(r * 19 + bl * 37);

      for (let ry = 0; ry < rows; ry++) {
        for (let cx = 0; cx < cols; cx++) {
          const x = cx * cw;
          const y = ry * rh;
          const v = (rand() - 0.5) * 26;
          const grad = ctx.createLinearGradient(x, y, x + cw, y);
          grad.addColorStop(0, `rgb(${clamp255(r + v - 22)},${clamp255(g + v - 22)},${clamp255(bl + v - 20)})`);
          grad.addColorStop(0.45, `rgb(${clamp255(r + v + 22)},${clamp255(g + v + 22)},${clamp255(bl + v + 24)})`);
          grad.addColorStop(1, `rgb(${clamp255(r + v - 26)},${clamp255(g + v - 26)},${clamp255(bl + v - 22)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, cw, rh);

          // Crisp tile lip shadow
          ctx.fillStyle = 'rgba(0,0,0,0.44)';
          ctx.fillRect(x, y + rh - 6, cw, 6);
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(x, y, cw, 3);

          const bGrad = bctx.createLinearGradient(x, y, x + cw, y);
          bGrad.addColorStop(0, 'rgb(60,60,60)');
          bGrad.addColorStop(0.5, 'rgb(235,235,235)');
          bGrad.addColorStop(1, 'rgb(55,55,55)');
          bctx.fillStyle = bGrad;
          bctx.fillRect(x, y, cw, rh - 4);
          bctx.fillStyle = 'rgb(20,20,20)';
          bctx.fillRect(x, y + rh - 5, cw, 5);

          const rv = clamp255(130 + (rand() - 0.5) * 46);
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.fillRect(x, y, cw, rh - 4);
          rctx.fillStyle = 'rgb(240,240,240)';
          rctx.fillRect(x, y + rh - 5, cw, 5);
        }
      }

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        bumpMap: finalizeTexture(b, { repeatX, repeatY, isColor: false }),
        roughnessMap: finalizeTexture(rm, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getWoodCladding(baseHex = 0xa06e3f, repeatX = 1.5, repeatY = 2) {
    return this._get(`wood_${baseHex}_${repeatX}_${repeatY}`, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const b = makeCanvas(sz, sz);
      const bctx = b.getContext('2d');

      const [r, g, bl] = hexToRgb(baseHex);
      const planks = 14;
      const ph = sz / planks;
      const rand = mulberry32(9917);

      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        const shift = (rand() - 0.5) * 32;
        ctx.fillStyle = `rgb(${clamp255(r + shift)},${clamp255(g + shift * 0.8)},${clamp255(bl + shift * 0.6)})`;
        ctx.fillRect(0, y, sz, ph - 3);
        for (let s = 0; s < 14; s++) {
          ctx.fillStyle = `rgba(55,25,8,${0.05 + rand() * 0.1})`;
          ctx.fillRect(0, y + rand() * (ph - 4), sz, 1 + rand() * 2);
        }
        ctx.fillStyle = 'rgba(20,10,5,0.62)';
        ctx.fillRect(0, y + ph - 3, sz, 3);

        bctx.fillStyle = 'rgb(195,195,195)';
        bctx.fillRect(0, y, sz, ph - 3);
        bctx.fillStyle = 'rgb(20,20,20)';
        bctx.fillRect(0, y + ph - 3, sz, 3);
      }

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        bumpMap: finalizeTexture(b, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getSolarPanel() {
    return this._get('solar_panel_512', () => {
      const w = 384;
      const h = 512;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#dce3ec';
      ctx.fillRect(0, 0, w, h);

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0a1c42');
      grad.addColorStop(0.42, '#13316e');
      grad.addColorStop(1, '#08152e');
      ctx.fillStyle = grad;
      ctx.fillRect(10, 10, w - 20, h - 20);

      const cols = 6;
      const rows = 10;
      const cw = (w - 20) / cols;
      const ch = (h - 20) / rows;
      ctx.strokeStyle = 'rgba(226,232,240,0.52)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i <= cols; i++) {
        ctx.beginPath();
        ctx.moveTo(10 + i * cw, 10);
        ctx.lineTo(10 + i * cw, h - 10);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        ctx.beginPath();
        ctx.moveTo(10, 10 + j * ch);
        ctx.lineTo(w - 10, 10 + j * ch);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(186,230,253,0.24)';
      ctx.lineWidth = 1;
      for (let i = 0; i < cols; i++) {
        for (const f of [0.25, 0.5, 0.75]) {
          const x = 10 + (i + f) * cw;
          ctx.beginPath();
          ctx.moveTo(x, 10);
          ctx.lineTo(x, h - 10);
          ctx.stroke();
        }
      }

      const sheen = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.65);
      sheen.addColorStop(0, 'rgba(255,255,255,0.2)');
      sheen.addColorStop(0.4, 'rgba(255,255,255,0.03)');
      sheen.addColorStop(1, 'rgba(125,211,252,0.1)');
      ctx.fillStyle = sheen;
      ctx.fillRect(10, 10, w - 20, h - 20);

      return finalizeTexture(c, { repeatX: 1, repeatY: 1, isColor: true });
    });
  }

  getAsphalt(repeatX = 14, repeatY = 1.4) {
    return this._get(`asphalt_${repeatX}_${repeatY}`, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rm = makeCanvas(sz, sz);
      const rctx = rm.getContext('2d');
      ctx.fillStyle = '#2d333e';
      ctx.fillRect(0, 0, sz, sz);
      rctx.fillStyle = 'rgb(205,205,205)';
      rctx.fillRect(0, 0, sz, sz);

      const rand = mulberry32(2026);
      for (let i = 0; i < 24000; i++) {
        const x = rand() * sz;
        const y = rand() * sz;
        const v = 32 + Math.floor(rand() * 44);
        ctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.48)`;
        ctx.fillRect(x, y, 1.5 + rand() * 2, 1.5 + rand() * 2);
      }

      // Subtle glossy tire tracks
      ctx.fillStyle = 'rgba(12,15,22,0.2)';
      ctx.fillRect(0, sz * 0.2, sz, sz * 0.14);
      ctx.fillRect(0, sz * 0.66, sz, sz * 0.14);
      rctx.fillStyle = 'rgba(125,125,125,0.6)';
      rctx.fillRect(0, sz * 0.2, sz, sz * 0.14);
      rctx.fillRect(0, sz * 0.66, sz, sz * 0.14);

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        roughnessMap: finalizeTexture(rm, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getPaving(repeatX = 16, repeatY = 1) {
    return this._get(`paving_${repeatX}_${repeatY}`, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const b = makeCanvas(sz, sz);
      const bctx = b.getContext('2d');
      ctx.fillStyle = '#666c75';
      ctx.fillRect(0, 0, sz, sz);
      bctx.fillStyle = 'rgb(40,40,40)';
      bctx.fillRect(0, 0, sz, sz);

      const rows = 12;
      const cols = 6;
      const rh = sz / rows;
      const cw = sz / cols;
      const rand = mulberry32(5519);
      for (let ry = 0; ry < rows; ry++) {
        const off = ry % 2 === 0 ? 0 : cw / 2;
        for (let cx = -1; cx <= cols; cx++) {
          const v = 138 + Math.floor((rand() - 0.5) * 32);
          ctx.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
          ctx.fillRect(cx * cw + off + 3, ry * rh + 3, cw - 6, rh - 6);
          bctx.fillStyle = `rgb(${clamp255(180 + (rand() - 0.5) * 30)},${clamp255(180 + (rand() - 0.5) * 30)},${clamp255(180 + (rand() - 0.5) * 30)})`;
          bctx.fillRect(cx * cw + off + 3, ry * rh + 3, cw - 6, rh - 6);
        }
      }

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        bumpMap: finalizeTexture(b, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getGrass(repeatX = 22, repeatY = 14) {
    return this._get(`grass_${repeatX}_${repeatY}`, () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#3d6e39';
      ctx.fillRect(0, 0, sz, sz);

      const rand = mulberry32(7731);
      for (let i = 0; i < 18000; i++) {
        const x = rand() * sz;
        const y = rand() * sz;
        const g = 86 + Math.floor(rand() * 58);
        const r = Math.floor(g * 0.56 + rand() * 16);
        const b = Math.floor(g * 0.4);
        ctx.fillStyle = `rgba(${r},${g},${b},0.42)`;
        ctx.fillRect(x, y, 2 + rand() * 4, 2 + rand() * 5);
      }

      return finalizeTexture(c, { repeatX, repeatY, isColor: true });
    });
  }

  getWindow(cols = 2, rows = 1, warmLit = false) {
    return this._get(`win512_${cols}_${rows}_${warmLit ? 1 : 0}`, () => {
      const sz = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#1e242d';
      ctx.fillRect(0, 0, sz, sz);

      const pad = 12;
      const gw = sz - pad * 2;
      const gh = sz - pad * 2;
      const grad = ctx.createLinearGradient(0, pad, sz, sz - pad);
      if (warmLit) {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.5, '#fbbf24');
        grad.addColorStop(1, '#c2690a');
      } else {
        grad.addColorStop(0, '#325a82');
        grad.addColorStop(0.35, '#689cc5');
        grad.addColorStop(0.6, '#234260');
        grad.addColorStop(1, '#122234');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(pad, pad, gw, gh);

      // Subtle interior curtain folds for lived-in realism
      ctx.fillStyle = warmLit ? 'rgba(255,250,220,0.22)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(pad, pad, gw * 0.16, gh);
      ctx.fillRect(pad + gw * 0.84, pad, gw * 0.16, gh);

      if (!warmLit) {
        // Sky reflection diagonal
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.moveTo(pad, pad + gh * 0.42);
        ctx.lineTo(pad + gw * 0.56, pad);
        ctx.lineTo(pad + gw * 0.78, pad);
        ctx.lineTo(pad, pad + gh * 0.68);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = '#1e242d';
      for (let i = 1; i < cols; i++) {
        ctx.fillRect(pad + (gw / cols) * i - 5, pad, 10, gh);
      }
      for (let j = 1; j < rows; j++) {
        ctx.fillRect(pad, pad + (gh / rows) * j - 5, gw, 10);
      }

      return finalizeTexture(c, { repeatX: 1, repeatY: 1, isColor: true });
    });
  }

  getLouver() {
    return this._get('louver', () => {
      const sz = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, sz, sz);
      for (let y = 10; y < sz; y += 16) {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(10, y, sz - 20, 8);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(10, y + 8, sz - 20, 5);
      }
      return finalizeTexture(c, { repeatX: 1, repeatY: 1, isColor: true });
    });
  }

  getAwning(stripeA = '#b91c1c', stripeB = '#f8fafc') {
    return this._get(`awning_${stripeA}_${stripeB}`, () => {
      const w = 256;
      const h = 128;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      const stripes = 8;
      const sw = w / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
        ctx.fillRect(i * sw, 0, sw, h);
      }
      return finalizeTexture(c, { repeatX: 2, repeatY: 1, isColor: true });
    });
  }

  getFloorParquet() {
    return this._get('parquet_512', () => {
      const sz = 512;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      const rand = mulberry32(31415);
      const rows = 10;
      const cols = 4;
      const rh = sz / rows;
      const cw = sz / cols;
      for (let ry = 0; ry < rows; ry++) {
        const off = ry % 2 === 0 ? 0 : cw * 0.45;
        for (let cx = -1; cx <= cols; cx++) {
          const v = (rand() - 0.5) * 28;
          ctx.fillStyle = `rgb(${clamp255(174 + v)},${clamp255(134 + v * 0.8)},${clamp255(92 + v * 0.6)})`;
          ctx.fillRect(cx * cw + off + 1.5, ry * rh + 1.5, cw - 3, rh - 3);
        }
      }
      return finalizeTexture(c, { repeatX: 2, repeatY: 2, isColor: true });
    });
  }

  getCloudTexture() {
    return this._get('cloud_alpha', () => {
      const sz = 256;
      const c = makeCanvas(sz, sz);
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, sz, sz);
      const puffs = [
        [128, 128, 62], [86, 138, 48], [172, 136, 50],
        [108, 102, 42], [150, 106, 40],
      ];
      for (const [x, y, r] of puffs) {
        const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
        grad.addColorStop(0, 'rgba(255,255,255,0.68)');
        grad.addColorStop(0.6, 'rgba(240,247,255,0.32)');
        grad.addColorStop(1, 'rgba(240,247,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }
}
