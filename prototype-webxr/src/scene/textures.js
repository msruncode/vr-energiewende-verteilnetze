import * as THREE from 'three';

/**
 * Lightweight deterministic pseudo-random generator for reproducible textures.
 */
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

function makeCanvas(w = 256, h = 256) {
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
  tex.anisotropy = 4;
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
 * Cached procedural PBR texture generator (0 external downloads, MIT-clean, Quest-3 ready).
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

  getPlaster(hexColor, grain = 10, repeatX = 2, repeatY = 2) {
    return this._get(`plaster_${hexColor}_${grain}_${repeatX}_${repeatY}`, () => {
      const w = 256;
      const h = 256;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      const b = makeCanvas(w, h);
      const bctx = b.getContext('2d');

      const [r, g, bl] = hexToRgb(hexColor);
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(0, 0, w, h);
      bctx.fillStyle = 'rgb(128,128,128)';
      bctx.fillRect(0, 0, w, h);

      const rand = mulberry32(r * 97 + g * 31 + bl * 13);
      for (let i = 0; i < 4200; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const sz = 1 + rand() * 3;
        const delta = (rand() - 0.5) * grain * 2;
        ctx.fillStyle = `rgba(${clamp255(r + delta)},${clamp255(g + delta)},${clamp255(bl + delta)},0.38)`;
        ctx.fillRect(x, y, sz, sz);
        const bv = clamp255(128 + delta * 3);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(x, y, sz, sz);
      }

      // Subtle architectural troweling clouds
      for (let i = 0; i < 18; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const rad = 28 + rand() * 44;
        const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
        const tone = rand() > 0.5 ? 255 : 0;
        grad.addColorStop(0, `rgba(${tone},${tone},${tone},0.035)`);
        grad.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        bumpMap: finalizeTexture(b, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getBrick(brickHex = 0x8f3f2f, mortarHex = 0xc9c2b6, repeatX = 2.5, repeatY = 2.5) {
    return this._get(`brick_${brickHex}_${mortarHex}_${repeatX}_${repeatY}`, () => {
      const w = 256;
      const h = 256;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      const b = makeCanvas(w, h);
      const bctx = b.getContext('2d');

      const [mr, mg, mb] = hexToRgb(mortarHex);
      const [br, bg, bb] = hexToRgb(brickHex);

      ctx.fillStyle = `rgb(${mr},${mg},${mb})`;
      ctx.fillRect(0, 0, w, h);
      bctx.fillStyle = 'rgb(70,70,70)';
      bctx.fillRect(0, 0, w, h);

      const rows = 12;
      const cols = 4;
      const rh = h / rows;
      const cw = w / cols;
      const gap = 3;
      const rand = mulberry32(4211);

      for (let ry = 0; ry < rows; ry++) {
        const offset = ry % 2 === 0 ? 0 : cw / 2;
        for (let cx = -1; cx <= cols; cx++) {
          const x = cx * cw + offset + gap * 0.5;
          const y = ry * rh + gap * 0.5;
          const bw = cw - gap;
          const bh = rh - gap;
          const shift = (rand() - 0.5) * 34;
          const warm = (rand() - 0.5) * 14;
          ctx.fillStyle = `rgb(${clamp255(br + shift + warm)},${clamp255(bg + shift * 0.7)},${clamp255(bb + shift * 0.55)})`;
          ctx.fillRect(x, y, bw, bh);

          // subtle kiln darkening on edges
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(x, y + bh - 2.5, bw, 2.5);
          ctx.fillStyle = 'rgba(255,235,215,0.07)';
          ctx.fillRect(x, y, bw, 2);

          const bv = clamp255(165 + (rand() - 0.5) * 40);
          bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bctx.fillRect(x, y, bw, bh);
        }
      }

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        bumpMap: finalizeTexture(b, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getRoofTiles(tileHex = 0x3b424d, repeatX = 4, repeatY = 3) {
    return this._get(`roof_${tileHex}_${repeatX}_${repeatY}`, () => {
      const w = 256;
      const h = 256;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      const b = makeCanvas(w, h);
      const bctx = b.getContext('2d');

      const [r, g, bl] = hexToRgb(tileHex);
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(0, 0, w, h);
      bctx.fillStyle = 'rgb(120,120,120)';
      bctx.fillRect(0, 0, w, h);

      const rows = 8;
      const cols = 10;
      const rh = h / rows;
      const cw = w / cols;
      const rand = mulberry32(r * 19 + bl * 37);

      for (let ry = 0; ry < rows; ry++) {
        for (let cx = 0; cx < cols; cx++) {
          const x = cx * cw;
          const y = ry * rh;
          const v = (rand() - 0.5) * 20;
          const grad = ctx.createLinearGradient(x, y, x + cw, y);
          grad.addColorStop(0, `rgb(${clamp255(r + v - 14)},${clamp255(g + v - 14)},${clamp255(bl + v - 12)})`);
          grad.addColorStop(0.5, `rgb(${clamp255(r + v + 14)},${clamp255(g + v + 14)},${clamp255(bl + v + 16)})`);
          grad.addColorStop(1, `rgb(${clamp255(r + v - 18)},${clamp255(g + v - 18)},${clamp255(bl + v - 15)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, cw, rh);

          // Overlapping shadow lip
          ctx.fillStyle = 'rgba(0,0,0,0.34)';
          ctx.fillRect(x, y + rh - 4, cw, 4);

          const bGrad = bctx.createLinearGradient(x, y, x + cw, y);
          bGrad.addColorStop(0, 'rgb(80,80,80)');
          bGrad.addColorStop(0.5, 'rgb(215,215,215)');
          bGrad.addColorStop(1, 'rgb(70,70,70)');
          bctx.fillStyle = bGrad;
          bctx.fillRect(x, y, cw, rh - 2);
          bctx.fillStyle = 'rgb(30,30,30)';
          bctx.fillRect(x, y + rh - 3, cw, 3);
        }
      }

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        bumpMap: finalizeTexture(b, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getWoodCladding(baseHex = 0x9b6b3e, repeatX = 1, repeatY = 2) {
    return this._get(`wood_${baseHex}_${repeatX}_${repeatY}`, () => {
      const w = 256;
      const h = 256;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      const b = makeCanvas(w, h);
      const bctx = b.getContext('2d');

      const [r, g, bl] = hexToRgb(baseHex);
      const planks = 12;
      const ph = h / planks;
      const rand = mulberry32(9917);

      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        const shift = (rand() - 0.5) * 26;
        ctx.fillStyle = `rgb(${clamp255(r + shift)},${clamp255(g + shift * 0.8)},${clamp255(bl + shift * 0.6)})`;
        ctx.fillRect(0, y, w, ph - 2);
        // grain lines
        for (let s = 0; s < 5; s++) {
          ctx.fillStyle = `rgba(60,30,10,${0.06 + rand() * 0.08})`;
          ctx.fillRect(0, y + rand() * (ph - 3), w, 1.5);
        }
        // shadow seam
        ctx.fillStyle = 'rgba(20,10,5,0.55)';
        ctx.fillRect(0, y + ph - 2, w, 2);

        bctx.fillStyle = 'rgb(180,180,180)';
        bctx.fillRect(0, y, w, ph - 2);
        bctx.fillStyle = 'rgb(30,30,30)';
        bctx.fillRect(0, y + ph - 2, w, 2);
      }

      return {
        map: finalizeTexture(c, { repeatX, repeatY, isColor: true }),
        bumpMap: finalizeTexture(b, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getSolarPanel() {
    return this._get('solar_panel', () => {
      const w = 256;
      const h = 384;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');

      // Brushed aluminum outer frame
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, w, h);

      // Deep monocrystalline navy-blue silicon base
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0f254f');
      grad.addColorStop(0.45, '#173873');
      grad.addColorStop(1, '#0b1b3a');
      ctx.fillStyle = grad;
      ctx.fillRect(8, 8, w - 16, h - 16);

      // Cell grid (6 x 10 half-cut look)
      const cols = 6;
      const rows = 10;
      const cw = (w - 16) / cols;
      const ch = (h - 16) / rows;
      ctx.strokeStyle = 'rgba(226,232,240,0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= cols; i++) {
        ctx.beginPath();
        ctx.moveTo(8 + i * cw, 8);
        ctx.lineTo(8 + i * cw, h - 8);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        ctx.beginPath();
        ctx.moveTo(8, 8 + j * ch);
        ctx.lineTo(w - 8, 8 + j * ch);
        ctx.stroke();
      }

      // Fine silver busbars
      ctx.strokeStyle = 'rgba(186,230,253,0.22)';
      ctx.lineWidth = 1;
      for (let i = 0; i < cols; i++) {
        for (const f of [0.33, 0.66]) {
          const x = 8 + (i + f) * cw;
          ctx.beginPath();
          ctx.moveTo(x, 8);
          ctx.lineTo(x, h - 8);
          ctx.stroke();
        }
      }

      // Diagonal glass sheen
      const sheen = ctx.createLinearGradient(0, 0, w * 0.8, h * 0.6);
      sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0.02)');
      sheen.addColorStop(1, 'rgba(125,211,252,0.08)');
      ctx.fillStyle = sheen;
      ctx.fillRect(8, 8, w - 16, h - 16);

      return finalizeTexture(c, { repeatX: 1, repeatY: 1, isColor: true });
    });
  }

  getAsphalt(repeatX = 12, repeatY = 1.6) {
    return this._get(`asphalt_${repeatX}_${repeatY}`, () => {
      const w = 256;
      const h = 256;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#313742';
      ctx.fillRect(0, 0, w, h);

      const rand = mulberry32(2026);
      for (let i = 0; i < 6500; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const v = 38 + Math.floor(rand() * 34);
        ctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.5)`;
        ctx.fillRect(x, y, 1.5 + rand() * 1.5, 1.5 + rand() * 1.5);
      }

      // Subtle tire wear bands
      ctx.fillStyle = 'rgba(15,18,24,0.16)';
      ctx.fillRect(0, h * 0.2, w, h * 0.14);
      ctx.fillRect(0, h * 0.66, w, h * 0.14);

      return finalizeTexture(c, { repeatX, repeatY, isColor: true });
    });
  }

  getPaving(repeatX = 16, repeatY = 1) {
    return this._get(`paving_${repeatX}_${repeatY}`, () => {
      const w = 256;
      const h = 256;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#737982';
      ctx.fillRect(0, 0, w, h);

      const rows = 8;
      const cols = 4;
      const rh = h / rows;
      const cw = w / cols;
      const rand = mulberry32(5519);
      for (let ry = 0; ry < rows; ry++) {
        const off = ry % 2 === 0 ? 0 : cw / 2;
        for (let cx = -1; cx <= cols; cx++) {
          const v = 132 + Math.floor((rand() - 0.5) * 26);
          ctx.fillStyle = `rgb(${v},${v - 1},${v - 3})`;
          ctx.fillRect(cx * cw + off + 2, ry * rh + 2, cw - 4, rh - 4);
        }
      }

      return finalizeTexture(c, { repeatX, repeatY, isColor: true });
    });
  }

  getGrass(repeatX = 18, repeatY = 12) {
    return this._get(`grass_${repeatX}_${repeatY}`, () => {
      const w = 256;
      const h = 256;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#3f6e3d';
      ctx.fillRect(0, 0, w, h);

      const rand = mulberry32(7731);
      for (let i = 0; i < 4200; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const g = 92 + Math.floor(rand() * 48);
        const r = Math.floor(g * 0.55 + rand() * 14);
        const b = Math.floor(g * 0.42);
        ctx.fillStyle = `rgba(${r},${g},${b},0.42)`;
        ctx.fillRect(x, y, 2 + rand() * 4, 2 + rand() * 4);
      }

      return finalizeTexture(c, { repeatX, repeatY, isColor: true });
    });
  }

  getWindow(cols = 2, rows = 1, warmLit = false) {
    return this._get(`win_${cols}_${rows}_${warmLit ? 1 : 0}`, () => {
      const w = 192;
      const h = 192;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');

      // Dark anthracite outer frame
      ctx.fillStyle = '#252b34';
      ctx.fillRect(0, 0, w, h);

      const pad = 10;
      const gw = w - pad * 2;
      const gh = h - pad * 2;
      const grad = ctx.createLinearGradient(0, pad, w, h - pad);
      if (warmLit) {
        grad.addColorStop(0, '#fde68a');
        grad.addColorStop(0.55, '#fbbf24');
        grad.addColorStop(1, '#d97706');
      } else {
        grad.addColorStop(0, '#385c7c');
        grad.addColorStop(0.38, '#5f8eb4');
        grad.addColorStop(0.55, '#2b4965');
        grad.addColorStop(1, '#1c3044');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(pad, pad, gw, gh);

      // Subtle sky reflection diagonal
      if (!warmLit) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.moveTo(pad, pad + gh * 0.45);
        ctx.lineTo(pad + gw * 0.52, pad);
        ctx.lineTo(pad + gw * 0.72, pad);
        ctx.lineTo(pad, pad + gh * 0.72);
        ctx.closePath();
        ctx.fill();
      }

      // Mullions
      ctx.fillStyle = '#252b34';
      for (let i = 1; i < cols; i++) {
        ctx.fillRect(pad + (gw / cols) * i - 4, pad, 8, gh);
      }
      for (let j = 1; j < rows; j++) {
        ctx.fillRect(pad, pad + (gh / rows) * j - 4, gw, 8);
      }

      return finalizeTexture(c, { repeatX: 1, repeatY: 1, isColor: true });
    });
  }

  getLouver() {
    return this._get('louver', () => {
      const w = 128;
      const h = 128;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, h);
      for (let y = 6; y < h; y += 10) {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(6, y, w - 12, 5);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(6, y + 5, w - 12, 3);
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
    return this._get('parquet', () => {
      const w = 256;
      const h = 256;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d');
      const rand = mulberry32(31415);
      const rows = 8;
      const cols = 3;
      const rh = h / rows;
      const cw = w / cols;
      for (let ry = 0; ry < rows; ry++) {
        const off = ry % 2 === 0 ? 0 : cw * 0.45;
        for (let cx = -1; cx <= cols; cx++) {
          const v = (rand() - 0.5) * 24;
          ctx.fillStyle = `rgb(${clamp255(168 + v)},${clamp255(132 + v * 0.8)},${clamp255(92 + v * 0.6)})`;
          ctx.fillRect(cx * cw + off + 1, ry * rh + 1, cw - 2, rh - 2);
        }
      }
      return finalizeTexture(c, { repeatX: 2, repeatY: 2, isColor: true });
    });
  }
}
