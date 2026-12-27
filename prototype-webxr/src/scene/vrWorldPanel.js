import * as THREE from 'three';

/**
 * Floating 3D VR Dashboard rendered to a CanvasTexture for full hands-on control
 * inside Meta Quest 3 immersive-vr (where HTML HUD is not rendered).
 */
export class VrWorldPanel {
  constructor(scene, callbacks) {
    this.callbacks = callbacks;
    this.visible = false;
    this.tab = 'demo'; // 'demo' | 'object' | 'charts'
    this.lang = 'de';
    this.lastState = null;
    this.lastSim = null;
    this.selected = { targetType: 'house', targetId: 'house_1' };
    this.radarEnabled = false;
    this.playing = false;
    this.world = 'grid';
    this.pcLevel = 'level1';
    this.ihsRemoved = false;
    this.thermalMode = false;
    this.tracePlaying = false;
    this.autoFly = false;
    this.buttons = [];

    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = 640;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.5),
      new THREE.MeshBasicMaterial({ map: this.texture, side: THREE.DoubleSide })
    );
    this.mesh.visible = false;
    this.mesh.userData = { isVrPanel: true };
    scene.add(this.mesh);
    this.render();
  }

  placeInFrontOf(camera, distance = 2.6) {
    const pos = new THREE.Vector3();
    const dir = new THREE.Vector3();
    camera.getWorldPosition(pos);
    camera.getWorldDirection(dir);
    dir.y = 0;
    if (dir.lengthSq() < 0.001) dir.set(0, 0, -1);
    dir.normalize();
    this.mesh.position.copy(pos).addScaledVector(dir, distance);
    this.mesh.position.y = Math.max(1.3, pos.y - 0.12);
    this.mesh.lookAt(pos.x, this.mesh.position.y, pos.z);
  }

  setVisible(flag, camera) {
    this.visible = Boolean(flag);
    this.mesh.visible = this.visible;
    if (this.visible && camera) {
      this.placeInFrontOf(camera);
    }
    this.render();
  }

  update({ state, sim, lang, selected, radarEnabled, playing, world, pcLevel, ihsRemoved, thermalMode, tracePlaying, autoFly }) {
    if (state) this.lastState = state;
    if (sim) this.lastSim = sim;
    if (lang) this.lang = lang;
    if (selected) this.selected = selected;
    if (radarEnabled !== undefined) this.radarEnabled = radarEnabled;
    if (playing !== undefined) this.playing = playing;
    if (world !== undefined) this.world = world;
    if (pcLevel !== undefined) this.pcLevel = pcLevel;
    if (ihsRemoved !== undefined) this.ihsRemoved = ihsRemoved;
    if (thermalMode !== undefined) this.thermalMode = thermalMode;
    if (tracePlaying !== undefined) this.tracePlaying = tracePlaying;
    if (autoFly !== undefined) this.autoFly = autoFly;
    if (this.visible) this.render();
  }

  handleUvClick(uv) {
    if (!uv) return false;
    const x = uv.x * this.canvas.width;
    const y = (1 - uv.y) * this.canvas.height;
    for (const btn of this.buttons) {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        btn.action();
        return true;
      }
    }
    return false;
  }

  _btn(x, y, w, h, label, action, bg = '#1e293b', border = '#38bdf8', fg = '#f8fafc') {
    const { ctx } = this;
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = fg;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);
    this.buttons.push({ x, y, w, h, action });
  }

  render() {
    const { ctx, canvas } = this;
    const de = this.lang !== 'en';
    this.buttons = [];

    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

    // Header
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(de ? 'VR-Leitstand · Energiewende Verteilnetz (Quest 3)' : 'VR Control Panel · Distribution Grid', 28, 42);

    // Tab strip (4 tabs: Demo, Object, Charts, Worlds/Math/PC)
    this._btn(28, 76, 232, 56, de ? '1 · Netz' : '1 · Grid', () => { this.tab = 'demo'; this.render(); }, this.tab === 'demo' ? '#0284c7' : '#1e293b');
    this._btn(272, 76, 232, 56, de ? '2 · Objekt' : '2 · Object', () => { this.tab = 'object'; this.render(); }, this.tab === 'object' ? '#0284c7' : '#1e293b');
    this._btn(516, 76, 232, 56, de ? '3 · Graphen' : '3 · Charts', () => { this.tab = 'charts'; this.render(); }, this.tab === 'charts' ? '#0284c7' : '#1e293b');
    this._btn(760, 76, 236, 56, de ? '4 · Mathe & PC' : '4 · Math & PC', () => { this.tab = 'worlds'; this.render(); }, this.tab === 'worlds' ? '#7c3aed' : '#1e293b', '#a855f7');

    const st = this.lastState;
    const sim = this.lastSim;

    if (this.tab === 'demo') {
      this._btn(28, 160, 470, 68, this.radarEnabled ? (de ? 'Bodenradar: AN (X-Ray)' : 'Ground Radar: ON') : (de ? 'Bodenradar: AUS' : 'Ground Radar: OFF'), () => this.callbacks.onToggleRadar(), this.radarEnabled ? '#059669' : '#1e293b');
      const isRural = st?.density === 'rural';
      this._btn(518, 160, 478, 68, isRural ? (de ? 'Bebauung: Ländlich → Städtisch' : 'Density: Rural → Urban') : (de ? 'Bebauung: Städtisch → Ländlich' : 'Density: Urban → Rural'), () => this.callbacks.onPatch('grid', 'grid', { density: isRural ? 'urban' : 'rural' }));

      this._btn(28, 248, 232, 62, de ? 'Vogelpersp.' : 'Overview', () => this.callbacks.onSetView('overview'));
      this._btn(272, 248, 232, 62, de ? '1:1 Straße' : '1:1 Street', () => this.callbacks.onSetView('street'));
      this._btn(516, 248, 234, 62, de ? 'Trafo (innen)' : 'Substation', () => this.callbacks.onSetView('trafo'));
      this._btn(762, 248, 234, 62, de ? 'Haus 1 (innen)' : 'House 1', () => this.callbacks.onSetView('house1'));

      const l1Is240 = st?.lines?.[0]?.cable_type === 'NAYY_4x240';
      this._btn(28, 336, 470, 72, l1Is240 ? 'Demo 1: L1 240 → 150 mm²' : 'Demo 1: L1 150 → 240 mm²', () => this.callbacks.onPatch('line', 'line_1', { cable_type: l1Is240 ? 'NAYY_4x150' : 'NAYY_4x240' }), '#1d4ed8');
      const h1Ev = st?.houses?.[0]?.vehicle_type === 'ev';
      this._btn(518, 336, 478, 72, h1Ev ? (de ? 'Demo 2: H1 E-Auto → ICE' : 'Demo 2: H1 EV → ICE') : (de ? 'Demo 2: H1 ICE → E-Auto' : 'Demo 2: H1 ICE → EV'), () => this.callbacks.onPatch('house', 'house_1', { vehicle_type: h1Ev ? 'ice' : 'ev' }), '#0f766e');

      this._btn(28, 430, 310, 66, this.playing ? (de ? 'Zeitraffer: STOP' : 'Time-Lapse: STOP') : (de ? 'Zeitraffer: START' : 'Time-Lapse: PLAY'), () => this.callbacks.onTogglePlay(), this.playing ? '#b45309' : '#1e293b');
      this._btn(352, 430, 206, 66, de ? 'Winter' : 'Winter', () => this.callbacks.onTime(st?.hour ?? 18, 'winter_workday'), st?.day_type === 'winter_workday' ? '#0284c7' : '#1e293b');
      this._btn(570, 430, 206, 66, de ? 'Sommer' : 'Summer', () => this.callbacks.onTime(13, 'summer_sunday'), st?.day_type === 'summer_sunday' ? '#0284c7' : '#1e293b');
      this._btn(788, 430, 208, 66, de ? 'Übergang' : 'Transition', () => this.callbacks.onTime(18, 'transition_workday'), st?.day_type === 'transition_workday' ? '#0284c7' : '#1e293b');

      this._btn(28, 524, 310, 68, de ? 'Sprache: DE → EN' : 'Lang: EN → DE', () => this.callbacks.onToggleLang());
      this._btn(352, 524, 310, 68, de ? 'DSGVO-Pause' : 'Privacy Pause', () => this.callbacks.onPause(), '#7f1d1d', '#f87171');
      this._btn(676, 524, 320, 68, de ? 'Reset Szenario' : 'Reset Scenario', () => this.callbacks.onReset());
    } else if (this.tab === 'object' && st) {
      const sel = this.selected || { targetType: 'house', targetId: 'house_1' };
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(`${de ? 'Auswahl' : 'Selected'}: ${sel.targetId.toUpperCase()}`, 32, 168);

      if (sel.targetType === 'house') {
        const h = st.houses.find((x) => x.id === sel.targetId) || st.houses[0];
        const nextHp = h.heat_pump_kw === 0 ? 6 : h.heat_pump_kw === 6 ? 12 : 0;
        const nextPv = h.pv_kwp === 0 ? 10 : h.pv_kwp === 10 ? 20 : 0;
        const nextBat = h.battery_kwh === 0 ? 10 : h.battery_kwh === 10 ? 20 : 0;
        const nextWb = h.wallbox_kw === 0 ? 11 : h.wallbox_kw === 11 ? 22 : 0;
        this._btn(28, 210, 470, 74, `${de ? 'Wärmepumpe' : 'Heat Pump'}: ${h.heat_pump_kw} kW →`, () => this.callbacks.onPatch('house', h.id, { heat_pump_kw: nextHp }));
        this._btn(518, 210, 478, 74, `§14a Flex: ${h.hp_flex_14a ? 'ON' : 'OFF'}`, () => this.callbacks.onPatch('house', h.id, { hp_flex_14a: !h.hp_flex_14a }), h.hp_flex_14a ? '#059669' : '#1e293b');
        this._btn(28, 304, 470, 74, `PV: ${h.pv_kwp} kWp →`, () => this.callbacks.onPatch('house', h.id, { pv_kwp: nextPv }));
        this._btn(518, 304, 478, 74, `${de ? 'Speicher' : 'Battery'}: ${h.battery_kwh} kWh →`, () => this.callbacks.onPatch('house', h.id, { battery_kwh: nextBat }));
        this._btn(28, 398, 470, 74, `${de ? 'Fahrzeug' : 'Vehicle'}: ${h.vehicle_type === 'ev' ? 'EV' : 'ICE'}`, () => this.callbacks.onPatch('house', h.id, { vehicle_type: h.vehicle_type === 'ev' ? 'ice' : 'ev' }));
        this._btn(518, 398, 478, 74, `Wallbox: ${h.wallbox_kw} kW →`, () => this.callbacks.onPatch('house', h.id, { wallbox_kw: nextWb }));
        this._btn(28, 492, 470, 74, `${de ? 'Saniert' : 'Renovated'}: ${h.renovated ? 'YES' : 'NO'}`, () => this.callbacks.onPatch('house', h.id, { renovated: !h.renovated }));
        this._btn(518, 492, 478, 74, `${de ? 'Smart-Laden' : 'Smart Charge'}: ${h.smart_charging ? 'ON' : 'OFF'}`, () => this.callbacks.onPatch('house', h.id, { smart_charging: !h.smart_charging }));
      } else if (sel.targetType === 'trafo') {
        const tr = st.trafo;
        this._btn(28, 220, 470, 84, `Trafo: ${tr.rated_kva} kVA → ${tr.rated_kva === 400 ? 630 : 400}`, () => this.callbacks.onPatch('trafo', 'trafo_1', { rated_kva: tr.rated_kva === 400 ? 630 : 400 }));
        this._btn(518, 220, 478, 84, `rONT: ${tr.ront_enabled ? 'ON' : 'OFF'}`, () => this.callbacks.onPatch('trafo', 'trafo_1', { ront_enabled: !tr.ront_enabled }), tr.ront_enabled ? '#059669' : '#1e293b');
        this._btn(28, 330, 470, 84, 'Tap -0.5 %', () => this.callbacks.onPatch('trafo', 'trafo_1', { tap_percent: tr.tap_percent - 0.5 }));
        this._btn(518, 330, 478, 84, 'Tap +0.5 %', () => this.callbacks.onPatch('trafo', 'trafo_1', { tap_percent: tr.tap_percent + 0.5 }));
      } else {
        this._btn(28, 220, 968, 84, 'L1: NAYY 150 ↔ 240 mm²', () => {
          const cur = st.lines[0].cable_type;
          this.callbacks.onPatch('line', 'line_1', { cable_type: cur === 'NAYY_4x150' ? 'NAYY_4x240' : 'NAYY_4x150' });
        });
        this._btn(28, 326, 968, 84, 'L2: NAYY 150 ↔ 240 mm²', () => {
          const cur = st.lines[1].cable_type;
          this.callbacks.onPatch('line', 'line_2', { cable_type: cur === 'NAYY_4x150' ? 'NAYY_4x240' : 'NAYY_4x150' });
        });
        this._btn(28, 432, 968, 84, 'L3: NAYY 150 ↔ 240 mm²', () => {
          const cur = st.lines[2].cable_type;
          this.callbacks.onPatch('line', 'line_3', { cable_type: cur === 'NAYY_4x150' ? 'NAYY_4x240' : 'NAYY_4x150' });
        });
      }
    } else if (this.tab === 'charts' && sim) {
      // 24h mini chart inside VR panel
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(28, 154, 968, 210);
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(28, 154, 968, 210);
      const ser = sim.timeseries_24h;
      const drawCurve = (key, color) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ser.forEach((pt, i) => {
          const px = 48 + (i / 23) * 928;
          const py = 344 - Math.min(1, pt[key] / 120) * 168;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      };
      drawCurve('max_line_load_pct', '#38bdf8');
      drawCurve('trafo_load_pct', '#22c55e');

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px system-ui, sans-serif';
      const sc = sim.gamification.score;
      const ec = sim.economics;
      ctx.fillText(`Score: ${sc}/100  ·  CAPEX: ${ec.capex_grid_eur.toLocaleString('de-DE')} €  ·  Ersparnis vs. Kupfer: ${ec.savings_vs_copper_eur.toLocaleString('de-DE')} €`, 32, 405);

      sim.gamification.missions.forEach((m, idx) => {
        ctx.fillStyle = m.completed ? '#22c55e' : '#cbd5e1';
        ctx.font = 'bold 21px system-ui, sans-serif';
        ctx.fillText(`${m.completed ? '✓' : '○'} ${de ? m.title_de : m.title_en}  (${m.progress})`, 32, 456 + idx * 42);
      });

      this._btn(28, 562, 470, 56, de ? 'PDF-Report öffnen' : 'Open PDF Report', () => this.callbacks.onExport('pdf'), '#0284c7');
      this._btn(518, 562, 478, 56, de ? 'Excel (.xlsx) öffnen' : 'Open Excel (.xlsx)', () => this.callbacks.onExport('xlsx'), '#059669');
    } else if (this.tab === 'worlds') {
      this._btn(28, 152, 472, 62, de ? '⚡ Zurück zum Verteilnetz' : '⚡ Back to Energy Grid', () => this.callbacks.onSetWorld?.('grid'), this.world === 'grid' ? '#059669' : '#1e293b');
      this._btn(520, 152, 476, 62, de ? '💻 Computer-Architektur (5 Ebenen)' : '💻 Computer Arch (5 Levels)', () => this.callbacks.onSetWorld?.('computer_lab'), this.world === 'computer_lab' ? '#0284c7' : '#1e293b', '#22d3ee');

      const rooms = [
        ['math_house_1', 'H1 · Hilbertraum ℓ²'],
        ['math_house_2', 'H2 · Riemann ζ(s)'],
        ['math_house_3', 'H3 · Hyperbolisch ℍ³'],
        ['math_house_4', 'H4 · p-adisch ℚ_p'],
        ['math_house_5', 'H5 · 4D Hopf S³→S²'],
        ['math_house_6', 'H6 · Cantor & Menger'],
        ['math_mandelbrot', 'M7 · Mandelbrot ∞'],
      ];
      rooms.forEach(([rid, lbl], idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const w = idx === 6 ? 964 : 472;
        this._btn(
          28 + col * 492,
          224 + row * 60,
          w,
          50,
          lbl,
          () => this.callbacks.onSetWorld?.(rid),
          this.world === rid ? '#7c3aed' : '#1e293b',
          rid === 'math_mandelbrot' ? '#f472b6' : '#c084fc'
        );
      });

      if (this.world.startsWith('math_')) {
        this._btn(28, 476, 236, 62, this.autoFly ? 'Autopilot: AN' : 'Autopilot: AUS', () => this.callbacks.onMathAutoFly?.(), this.autoFly ? '#059669' : '#1e293b');
        this._btn(276, 476, 224, 62, 'Param −', () => this.callbacks.onMathParamStep?.(-1));
        this._btn(512, 476, 224, 62, 'Param +', () => this.callbacks.onMathParamStep?.(1));
        this._btn(748, 476, 248, 62, 'Preset ▶', () => this.callbacks.onMathPresetNext?.(), '#7c3aed', '#f472b6');
      } else if (this.world === 'computer_lab') {
        ['level1', 'level2', 'level3', 'level4', 'level5'].forEach((lv, i) => {
          this._btn(28 + i * 195, 464, 184, 58, `Ebene ${i + 1}`, () => this.callbacks.onPcLevel?.(lv), this.pcLevel === lv ? '#0284c7' : '#1e293b');
        });
        this._btn(28, 538, 232, 62, this.ihsRemoved ? 'IHS: Ab' : 'IHS: Drauf', () => this.callbacks.onPcToggleIhs?.());
        this._btn(272, 538, 232, 62, this.thermalMode ? 'Thermal: AN' : 'Thermal: AUS', () => this.callbacks.onPcToggleThermal?.(), this.thermalMode ? '#b91c1c' : '#1e293b');
        this._btn(516, 538, 232, 62, this.tracePlaying ? 'Trace: STOP' : 'Trace: PLAY', () => this.callbacks.onPcTracePlay?.(), '#0f766e');
        this._btn(760, 538, 236, 62, 'Trace: Schritt ▶', () => this.callbacks.onPcTraceNext?.(), '#1d4ed8');
      }
    }

    this.texture.needsUpdate = true;
  }
}
