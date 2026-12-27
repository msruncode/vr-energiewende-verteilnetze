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

function hash2D(ix, iy, seed = 1337) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x, y, period = 16, seed = 1337) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const n00 = hash2D(x0, y0, seed);
  const n10 = hash2D(x1, y0, seed);
  const n01 = hash2D(x0, y1, seed);
  const n11 = hash2D(x1, y1, seed);
  return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v;
}

function fbm(u, v, seed = 1337) {
  return (
    valueNoise(u * 4, v * 4, 4, seed) * 0.5 +
    valueNoise(u * 8, v * 8, 8, seed + 17) * 0.28 +
    valueNoise(u * 16, v * 16, 16, seed + 31) * 0.14 +
    valueNoise(u * 32, v * 32, 32, seed + 53) * 0.08
  );
}

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function makeDataTex(data, w, h, { repeatX = 1, repeatY = 1, isColor = true } = {}) {
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.flipY = true;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightToNormalDataTex(heightBuf, w, h, strength = 2.5, repeatX = 1, repeatY = 1) {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const ym = (y - 1 + h) % h;
    const yp = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const dx = (heightBuf[y * w + xp] - heightBuf[y * w + xm]) * strength;
      const dy = (heightBuf[yp * w + x] - heightBuf[ym * w + x]) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      const idx = (y * w + x) * 4;
      out[idx] = clamp255((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = clamp255((ny * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = clamp255((nz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return makeDataTex(out, w, h, { repeatX, repeatY, isColor: false });
}

/**
 * Pure-math THREE.DataTexture PBR engine (map + true tangent-space normalMap + roughnessMap).
 * Zero dependency on HTMLCanvasElement -> immune to Firefox resistFingerprinting / canvas blockers!
 */
export class TextureLibrary {
  constructor() {
    this.cache = new Map();
  }

  _get(key, builder) {
    if (!this.cache.has(key)) this.cache.set(key, builder());
    return this.cache.get(key);
  }

  getPlaster(hexColor, grain = 12, repeatX = 2, repeatY = 2) {
    return this._get(`plaster_${hexColor}_${grain}_${repeatX}_${repeatY}`, () => {
      const sz = 256;
      const col = new Uint8Array(sz * sz * 4);
      const rough = new Uint8Array(sz * sz * 4);
      const height = new Float32Array(sz * sz);
      const [br, bg, bb] = hexToRgb(hexColor);
      const seed = br * 31 + bg * 17 + bb * 7;

      for (let y = 0; y < sz; y++) {
        const v = y / sz;
        for (let x = 0; x < sz; x++) {
          const u = x / sz;
          const n = fbm(u, v, seed);
          const micro = hash2D(x, y, seed + 99) - 0.5;
          const delta = (n - 0.5) * grain * 1.9 + micro * grain * 1.2;
          const i = y * sz + x;
          const p = i * 4;
          col[p] = clamp255(br + delta);
          col[p + 1] = clamp255(bg + delta);
          col[p + 2] = clamp255(bb + delta);
          col[p + 3] = 255;
          height[i] = n * 0.65 + (micro + 0.5) * 0.35;
          const rv = clamp255(210 + (n - 0.5) * 44);
          rough[p] = rv; rough[p + 1] = rv; rough[p + 2] = rv; rough[p + 3] = 255;
        }
      }
      return {
        map: makeDataTex(col, sz, sz, { repeatX, repeatY, isColor: true }),
        normalMap: heightToNormalDataTex(height, sz, sz, 1.8, repeatX, repeatY),
        roughnessMap: makeDataTex(rough, sz, sz, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getBrick(brickHex = 0x8e3e2f, mortarHex = 0xc9c2b5, repeatX = 2.6, repeatY = 2.6) {
    return this._get(`brick_${brickHex}_${mortarHex}_${repeatX}_${repeatY}`, () => {
      const sz = 256;
      const col = new Uint8Array(sz * sz * 4);
      const rough = new Uint8Array(sz * sz * 4);
      const height = new Float32Array(sz * sz);
      const [br, bg, bb] = hexToRgb(brickHex);
      const [mr, mg, mb] = hexToRgb(mortarHex);
      const rows = 12;
      const cols = 4;
      const rh = sz / rows;
      const cw = sz / cols;

      for (let y = 0; y < sz; y++) {
        const ry = Math.floor(y / rh);
        const ly = (y % rh) / rh;
        const offset = (ry % 2) * (cw * 0.5);
        for (let x = 0; x < sz; x++) {
          const sx = (x + offset) % sz;
          const cx = Math.floor(sx / cw);
          const lx = (sx % cw) / cw;
          const i = y * sz + x;
          const p = i * 4;
          const mortar = lx < 0.045 || lx > 0.955 || ly < 0.12 || ly > 0.88;
          const micro = hash2D(x, y, 4211) - 0.5;
          if (mortar) {
            col[p] = clamp255(mr + micro * 16);
            col[p + 1] = clamp255(mg + micro * 16);
            col[p + 2] = clamp255(mb + micro * 16);
            col[p + 3] = 255;
            height[i] = 0.12 + micro * 0.06;
            rough[p] = 242; rough[p + 1] = 242; rough[p + 2] = 242; rough[p + 3] = 255;
          } else {
            const tileRnd = hash2D(cx, ry, 712);
            const kilnDark = tileRnd < 0.14 ? -32 : 0;
            const shift = (tileRnd - 0.5) * 38 + kilnDark;
            const n = fbm(x / sz, y / sz, 919);
            const grain = (n - 0.5) * 20 + micro * 16;
            col[p] = clamp255(br + shift + grain);
            col[p + 1] = clamp255(bg + shift * 0.65 + grain * 0.8);
            col[p + 2] = clamp255(bb + shift * 0.55 + grain * 0.7);
            col[p + 3] = 255;
            const bevel = Math.min(lx - 0.045, 0.955 - lx, (ly - 0.12) * 0.5, (0.88 - ly) * 0.5);
            height[i] = Math.min(1.0, 0.68 + bevel * 3.0) + (n - 0.5) * 0.12;
            const rv = clamp255(178 + (tileRnd - 0.5) * 44);
            rough[p] = rv; rough[p + 1] = rv; rough[p + 2] = rv; rough[p + 3] = 255;
          }
        }
      }
      return {
        map: makeDataTex(col, sz, sz, { repeatX, repeatY, isColor: true }),
        normalMap: heightToNormalDataTex(height, sz, sz, 4.5, repeatX, repeatY),
        roughnessMap: makeDataTex(rough, sz, sz, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getRoofTiles(tileHex = 0x3b424d, repeatX = 5, repeatY = 3.5) {
    return this._get(`roof_${tileHex}_${repeatX}_${repeatY}`, () => {
      const sz = 256;
      const col = new Uint8Array(sz * sz * 4);
      const rough = new Uint8Array(sz * sz * 4);
      const height = new Float32Array(sz * sz);
      const [br, bg, bb] = hexToRgb(tileHex);
      const rows = 9;
      const cols = 10;

      for (let y = 0; y < sz; y++) {
        const fy = (y / sz) * rows;
        const ry = Math.floor(fy);
        const ly = fy - ry;
        for (let x = 0; x < sz; x++) {
          const fx = (x / sz) * cols;
          const cx = Math.floor(fx);
          const lx = fx - cx;
          const wave = Math.sin(lx * Math.PI);
          const tileVar = (hash2D(cx, ry, br + bb) - 0.5) * 26;
          const lip = ly < 0.11 ? -0.42 : 0.0;
          const shade = (wave - 0.45) * 40 + tileVar + lip * 58;
          const i = y * sz + x;
          const p = i * 4;
          col[p] = clamp255(br + shade);
          col[p + 1] = clamp255(bg + shade);
          col[p + 2] = clamp255(bb + shade);
          col[p + 3] = 255;
          height[i] = Math.max(0, wave * 0.72 + ly * 0.22 + (ly < 0.11 ? -0.4 : 0));
          const rv = clamp255(ly < 0.11 ? 235 : 132 + (1 - wave) * 45);
          rough[p] = rv; rough[p + 1] = rv; rough[p + 2] = rv; rough[p + 3] = 255;
        }
      }
      return {
        map: makeDataTex(col, sz, sz, { repeatX, repeatY, isColor: true }),
        normalMap: heightToNormalDataTex(height, sz, sz, 4.8, repeatX, repeatY),
        roughnessMap: makeDataTex(rough, sz, sz, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getWoodCladding(baseHex = 0xa06e3f, repeatX = 1.5, repeatY = 2) {
    return this._get(`wood_${baseHex}_${repeatX}_${repeatY}`, () => {
      const sz = 256;
      const col = new Uint8Array(sz * sz * 4);
      const height = new Float32Array(sz * sz);
      const [br, bg, bb] = hexToRgb(baseHex);
      const planks = 12;

      for (let y = 0; y < sz; y++) {
        const fy = (y / sz) * planks;
        const pi = Math.floor(fy);
        const ly = fy - pi;
        const pVar = (hash2D(pi, 7, 331) - 0.5) * 32;
        const seam = ly < 0.08 || ly > 0.94;
        for (let x = 0; x < sz; x++) {
          const i = y * sz + x;
          const p = i * 4;
          const grain = Math.sin((x / sz) * 18 + fbm(x / sz, y / sz, pi + 5) * 6) * 10;
          if (seam) {
            col[p] = clamp255(br * 0.35);
            col[p + 1] = clamp255(bg * 0.35);
            col[p + 2] = clamp255(bb * 0.35);
            col[p + 3] = 255;
            height[i] = 0.08;
          } else {
            col[p] = clamp255(br + pVar + grain);
            col[p + 1] = clamp255(bg + pVar * 0.8 + grain * 0.7);
            col[p + 2] = clamp255(bb + pVar * 0.6 + grain * 0.5);
            col[p + 3] = 255;
            height[i] = 0.75 + grain * 0.015;
          }
        }
      }
      return {
        map: makeDataTex(col, sz, sz, { repeatX, repeatY, isColor: true }),
        normalMap: heightToNormalDataTex(height, sz, sz, 3.2, repeatX, repeatY),
      };
    });
  }

  getSolarPanel() {
    return this._get('solar_data', () => {
      const w = 256;
      const h = 384;
      const col = new Uint8Array(w * h * 4);
      const cols = 6;
      const rows = 10;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = (y * w + x) * 4;
          const border = x < 8 || x >= w - 8 || y < 8 || y >= h - 8;
          if (border) {
            col[p] = 216; col[p + 1] = 224; col[p + 2] = 234; col[p + 3] = 255;
            continue;
          }
          const cx = ((x - 8) / (w - 16)) * cols;
          const cy = ((y - 8) / (h - 16)) * rows;
          const fx = cx - Math.floor(cx);
          const fy = cy - Math.floor(cy);
          const gridLine = fx < 0.045 || fy < 0.035;
          const busbar = Math.abs(fx - 0.33) < 0.012 || Math.abs(fx - 0.66) < 0.012;
          if (gridLine) {
            col[p] = 200; col[p + 1] = 218; col[p + 2] = 235; col[p + 3] = 255;
          } else if (busbar) {
            col[p] = 115; col[p + 1] = 152; col[p + 2] = 204; col[p + 3] = 255;
          } else {
            const sheen = (x / w) * 0.4 + (y / h) * 0.4;
            col[p] = clamp255(10 + sheen * 16);
            col[p + 1] = clamp255(30 + sheen * 32);
            col[p + 2] = clamp255(72 + sheen * 54);
            col[p + 3] = 255;
          }
        }
      }
      return makeDataTex(col, w, h, { repeatX: 1, repeatY: 1, isColor: true });
    });
  }

  getAsphalt(repeatX = 14, repeatY = 1.4) {
    return this._get(`asphalt_${repeatX}_${repeatY}`, () => {
      const sz = 256;
      const col = new Uint8Array(sz * sz * 4);
      const rough = new Uint8Array(sz * sz * 4);
      const height = new Float32Array(sz * sz);
      for (let y = 0; y < sz; y++) {
        const v = y / sz;
        const tireBand = (v > 0.18 && v < 0.33) || (v > 0.67 && v < 0.82);
        for (let x = 0; x < sz; x++) {
          const u = x / sz;
          const micro = hash2D(x, y, 2026) - 0.5;
          const puddleN = fbm(u, v, 888);
          // Cyberpunk subtle damp patches / rain puddles reflect Neon & Sky!
          const isDamp = puddleN > 0.58;
          const base = tireBand ? 38 : 48;
          const darken = isDamp ? -11 : 0;
          const i = y * sz + x;
          const p = i * 4;
          col[p] = clamp255(base + darken + micro * 22);
          col[p + 1] = clamp255(base + darken + 2 + micro * 22);
          col[p + 2] = clamp255(base + darken + 7 + micro * 24);
          col[p + 3] = 255;
          height[i] = isDamp ? 0.48 : 0.5 + micro * 0.42;
          const rv = clamp255(isDamp ? 42 : tireBand ? 128 : 206);
          rough[p] = rv; rough[p + 1] = rv; rough[p + 2] = rv; rough[p + 3] = 255;
        }
      }
      return {
        map: makeDataTex(col, sz, sz, { repeatX, repeatY, isColor: true }),
        normalMap: heightToNormalDataTex(height, sz, sz, 2.2, repeatX, repeatY),
        roughnessMap: makeDataTex(rough, sz, sz, { repeatX, repeatY, isColor: false }),
      };
    });
  }

  getPaving(repeatX = 16, repeatY = 1) {
    return this._get(`paving_${repeatX}_${repeatY}`, () => {
      const sz = 256;
      const col = new Uint8Array(sz * sz * 4);
      const height = new Float32Array(sz * sz);
      const rows = 8;
      const cols = 4;
      const rh = sz / rows;
      const cw = sz / cols;
      for (let y = 0; y < sz; y++) {
        const ry = Math.floor(y / rh);
        const ly = (y % rh) / rh;
        const off = (ry % 2) * (cw * 0.5);
        for (let x = 0; x < sz; x++) {
          const sx = (x + off) % sz;
          const cx = Math.floor(sx / cw);
          const lx = (sx % cw) / cw;
          const seam = lx < 0.05 || lx > 0.95 || ly < 0.09 || ly > 0.91;
          const i = y * sz + x;
          const p = i * 4;
          const micro = hash2D(x, y, 5519) - 0.5;
          if (seam) {
            col[p] = 88; col[p + 1] = 92; col[p + 2] = 100; col[p + 3] = 255;
            height[i] = 0.14;
          } else {
            const v = 136 + (hash2D(cx, ry, 234) - 0.5) * 28 + micro * 12;
            col[p] = clamp255(v); col[p + 1] = clamp255(v - 2); col[p + 2] = clamp255(v - 5); col[p + 3] = 255;
            height[i] = 0.8 + micro * 0.08;
          }
        }
      }
      return {
        map: makeDataTex(col, sz, sz, { repeatX, repeatY, isColor: true }),
        normalMap: heightToNormalDataTex(height, sz, sz, 3.6, repeatX, repeatY),
      };
    });
  }

  getGrass(repeatX = 22, repeatY = 14) {
    return this._get(`grass_${repeatX}_${repeatY}`, () => {
      const sz = 256;
      const col = new Uint8Array(sz * sz * 4);
      for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
          const n = fbm(x / sz, y / sz, 7731);
          const micro = hash2D(x, y, 444) - 0.5;
          const g = 88 + n * 48 + micro * 28;
          const p = (y * sz + x) * 4;
          col[p] = clamp255(g * 0.56);
          col[p + 1] = clamp255(g);
          col[p + 2] = clamp255(g * 0.4);
          col[p + 3] = 255;
        }
      }
      return makeDataTex(col, sz, sz, { repeatX, repeatY, isColor: true });
    });
  }

  getWindow(cols = 2, rows = 1, warmLit = false) {
    return this._get(`win_${cols}_${rows}_${warmLit ? 1 : 0}`, () => {
      const sz = 128;
      const col = new Uint8Array(sz * sz * 4);
      for (let y = 0; y < sz; y++) {
        const fy = y / sz;
        for (let x = 0; x < sz; x++) {
          const fx = x / sz;
          const p = (y * sz + x) * 4;
          const frame = fx < 0.06 || fx > 0.94 || fy < 0.06 || fy > 0.94;
          let mullion = false;
          for (let i = 1; i < cols; i++) if (Math.abs(fx - i / cols) < 0.025) mullion = true;
          for (let j = 1; j < rows; j++) if (Math.abs(fy - j / rows) < 0.025) mullion = true;
          if (frame || mullion) {
            col[p] = 30; col[p + 1] = 36; col[p + 2] = 45; col[p + 3] = 255;
          } else if (warmLit) {
            const curtain = fx < 0.2 || fx > 0.8 ? 0.85 : 1.0;
            col[p] = clamp255((254 - fy * 34) * curtain);
            col[p + 1] = clamp255((222 - fy * 68) * curtain);
            col[p + 2] = clamp255((110 - fy * 52) * curtain);
            col[p + 3] = 255;
          } else {
            const refl = Math.abs(fx * 0.85 + fy * 0.65 - 0.8) < 0.14 ? 38 : 0;
            const curtain = fx < 0.18 || fx > 0.82 ? 16 : 0;
            col[p] = clamp255(44 + fy * 36 + refl + curtain);
            col[p + 1] = clamp255(82 + fy * 52 + refl + curtain);
            col[p + 2] = clamp255(120 + fy * 58 + refl + curtain);
            col[p + 3] = 255;
          }
        }
      }
      return makeDataTex(col, sz, sz, { repeatX: 1, repeatY: 1, isColor: true });
    });
  }

  getLouver() {
    return this._get('louver_data', () => {
      const sz = 128;
      const col = new Uint8Array(sz * sz * 4);
      for (let y = 0; y < sz; y++) {
        const slat = (y % 12) < 6;
        for (let x = 0; x < sz; x++) {
          const p = (y * sz + x) * 4;
          const border = x < 6 || x > sz - 6 || y < 6 || y > sz - 6;
          if (border || slat) {
            col[p] = 86; col[p + 1] = 98; col[p + 2] = 114; col[p + 3] = 255;
          } else {
            col[p] = 18; col[p + 1] = 24; col[p + 2] = 34; col[p + 3] = 255;
          }
        }
      }
      return makeDataTex(col, sz, sz, { repeatX: 1, repeatY: 1, isColor: true });
    });
  }

  getAwning(stripeA = 0xb91c1c, stripeB = 0xf8fafc) {
    return this._get(`awning_${stripeA}_${stripeB}`, () => {
      const w = 128;
      const h = 64;
      const col = new Uint8Array(w * h * 4);
      const a = hexToRgb(stripeA);
      const b = hexToRgb(stripeB);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const c = Math.floor((x / w) * 8) % 2 === 0 ? a : b;
          const p = (y * w + x) * 4;
          col[p] = c[0]; col[p + 1] = c[1]; col[p + 2] = c[2]; col[p + 3] = 255;
        }
      }
      return makeDataTex(col, w, h, { repeatX: 2, repeatY: 1, isColor: true });
    });
  }

  getFloorParquet() {
    return this._get('parquet_data', () => {
      const sz = 256;
      const col = new Uint8Array(sz * sz * 4);
      const rows = 8;
      const cols = 3;
      const rh = sz / rows;
      const cw = sz / cols;
      for (let y = 0; y < sz; y++) {
        const ry = Math.floor(y / rh);
        const ly = (y % rh) / rh;
        const off = (ry % 2) * (cw * 0.45);
        for (let x = 0; x < sz; x++) {
          const sx = (x + off) % sz;
          const cx = Math.floor(sx / cw);
          const lx = (sx % cw) / cw;
          const p = (y * sz + x) * 4;
          if (lx < 0.025 || ly < 0.05) {
            col[p] = 92; col[p + 1] = 68; col[p + 2] = 44; col[p + 3] = 255;
          } else {
            const v = (hash2D(cx, ry, 314) - 0.5) * 32;
            col[p] = clamp255(174 + v);
            col[p + 1] = clamp255(132 + v * 0.8);
            col[p + 2] = clamp255(90 + v * 0.6);
            col[p + 3] = 255;
          }
        }
      }
      return makeDataTex(col, sz, sz, { repeatX: 2, repeatY: 2, isColor: true });
    });
  }

  getCloudTexture() {
    return this._get('cloud_data', () => {
      const sz = 128;
      const col = new Uint8Array(sz * sz * 4);
      for (let y = 0; y < sz; y++) {
        const dy = (y / sz - 0.5) * 2;
        for (let x = 0; x < sz; x++) {
          const dx = (x / sz - 0.5) * 2;
          const d = Math.hypot(dx * 0.85, dy * 1.15);
          const n = fbm(x / sz, y / sz, 555);
          const alpha = Math.max(0, Math.min(1, (1 - d) * 1.35 * (0.55 + n * 0.65)));
          const p = (y * sz + x) * 4;
          col[p] = 248; col[p + 1] = 251; col[p + 2] = 255;
          col[p + 3] = clamp255(alpha * 220);
        }
      }
      const tex = new THREE.DataTexture(col, sz, sz, THREE.RGBAFormat);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    });
  }
}
