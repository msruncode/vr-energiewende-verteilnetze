import { t } from '../i18n.js';
import { renderInspector } from './inspector.js';

function render24hSvg(sim, currentHour) {
  if (!sim || !sim.timeseries_24h) return '';
  const w = 290;
  const h = 112;
  const ser = sim.timeseries_24h;
  const yOf = (pct) => h - 14 - (Math.min(120, Math.max(0, pct)) / 120) * (h - 24);
  const pathOf = (key) => ser.map((pt, i) => {
    const x = 26 + (i / 23) * (w - 36);
    const y = yOf(pt[key]);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const cx = (26 + (currentHour / 23) * (w - 36)).toFixed(1);
  const y80 = yOf(80).toFixed(1);
  const y100 = yOf(100).toFixed(1);
  return `
    <svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="24h grid load chart">
      <rect width="${w}" height="${h}" rx="7" fill="#0b1220"/>
      <line x1="24" y1="${y80}" x2="${w - 8}" y2="${y80}" stroke="rgba(245,158,11,0.5)" stroke-width="1" stroke-dasharray="3,2"/>
      <line x1="24" y1="${y100}" x2="${w - 8}" y2="${y100}" stroke="rgba(239,68,68,0.6)" stroke-width="1" stroke-dasharray="3,2"/>
      <text x="2" y="${Number(y80) + 3}" fill="#f59e0b" font-size="8.5" font-family="system-ui">80%</text>
      <text x="0" y="${Number(y100) + 3}" fill="#ef4444" font-size="8.5" font-family="system-ui">100%</text>
      <path d="${pathOf('max_line_load_pct')}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="${pathOf('trafo_load_pct')}" fill="none" stroke="#22c55e" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="${cx}" y1="6" x2="${cx}" y2="${h - 14}" stroke="rgba(248,250,252,0.6)" stroke-width="1.2"/>
      <text x="26" y="12" fill="#38bdf8" font-size="8.5" font-family="system-ui">— Max. Leitung</text>
      <text x="102" y="12" fill="#22c55e" font-size="8.5" font-family="system-ui">— Trafo</text>
      ${[0, 6, 12, 18, 23].map((hr) => `<text x="${(26 + (hr / 23) * (w - 36) - 6).toFixed(1)}" y="${h - 2}" fill="#94a3b8" font-size="9" font-family="system-ui">${hr}h</text>`).join('')}
    </svg>
  `;
}

export class DesktopHud {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.topbar = document.getElementById('topbar');
    this.leftPanel = document.getElementById('left-panel');
    this.rightPanel = document.getElementById('right-panel');
    this.timelineBar = document.getElementById('timeline-bar');
    this.toastArea = document.getElementById('toast-area');
    this.vrSupported = false;
  }

  setVrSupported(flag) {
    this.vrSupported = Boolean(flag);
  }

  showToast(message, isError = false) {
    const el = document.createElement('div');
    el.className = `toast${isError ? ' error' : ''}`;
    el.textContent = message;
    this.toastArea.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  render(appState) {
    const {
      lang, status, sessionId, userId, mode, role, participantsCount,
      state, sim, view, radarEnabled, selected, playing,
      ultraGfx, soundEnabled, badgesVisible, baseline,
    } = appState;
    const de = lang !== 'en';

    // Topbar
    const dotCls = status === 'connected' ? '' : status === 'connecting' ? 'warn' : 'offline';
    const statusTxt = status === 'connected' ? t(lang, 'connected') : status === 'connecting' ? t(lang, 'connecting') : t(lang, 'offline');
    this.topbar.innerHTML = `
      <div class="brand">
        <span class="brand-dot ${dotCls}" title="${statusTxt}"></span>
        <div>
          <div class="brand-title">${t(lang, 'appTitle')}</div>
          <div class="brand-sub">${t(lang, 'appSub')}</div>
        </div>
      </div>
      <div class="topbar-controls">
        <span class="pill" title="Session & anonymous ID">${sessionId} · ${userId || '…'} · 👥 ${participantsCount}</span>
        <select class="select-compact" id="sel-mode" aria-label="Mode">
          <option value="single" ${mode === 'single' ? 'selected' : ''}>${t(lang, 'modeSingle')}</option>
          <option value="multi" ${mode === 'multi' ? 'selected' : ''}>${t(lang, 'modeMulti')}</option>
        </select>
        <select class="select-compact" id="sel-role" aria-label="Role">
          <option value="student" ${role === 'student' ? 'selected' : ''}>${t(lang, 'roleStudent')}</option>
          <option value="lecturer" ${role === 'lecturer' ? 'selected' : ''}>${t(lang, 'roleLecturer')}</option>
        </select>
        <button type="button" class="btn btn-sm" id="btn-sessions">${t(lang, 'sessionsBtn')}</button>
        <button type="button" class="btn btn-sm ${ultraGfx ? 'btn-active' : ''}" id="btn-gfx">${ultraGfx ? t(lang, 'gfxUltra') : t(lang, 'gfxFast')}</button>
        <button type="button" class="btn btn-sm ${soundEnabled ? 'btn-active' : ''}" id="btn-sound">${soundEnabled ? t(lang, 'soundOn') : t(lang, 'soundOff')}</button>
        <button type="button" class="btn btn-sm ${badgesVisible ? 'btn-active' : ''}" id="btn-badges">${badgesVisible ? t(lang, 'badgesOn') : t(lang, 'badgesOff')}</button>
        <button type="button" class="btn btn-sm" id="btn-lang">${de ? 'DE / EN' : 'EN / DE'}</button>
        <button type="button" class="btn btn-sm" id="btn-tutorial">${t(lang, 'tutorial')}</button>
        <button type="button" class="btn btn-sm btn-danger" id="btn-pause">${t(lang, 'pauseBtn')}</button>
        <button type="button" class="btn btn-sm btn-vr" id="btn-vr">${this.vrSupported ? t(lang, 'startVr') : t(lang, 'vrUnsupported')}</button>
      </div>
    `;

    this.topbar.querySelector('#sel-mode').addEventListener('change', (e) => this.callbacks.onModeChange(e.target.value));
    this.topbar.querySelector('#sel-role').addEventListener('change', (e) => this.callbacks.onRoleChange(e.target.value));
    this.topbar.querySelector('#btn-sessions').addEventListener('click', () => this.callbacks.onOpenSessions());
    this.topbar.querySelector('#btn-gfx').addEventListener('click', () => this.callbacks.onToggleGfx());
    this.topbar.querySelector('#btn-sound').addEventListener('click', () => this.callbacks.onToggleSound());
    this.topbar.querySelector('#btn-badges').addEventListener('click', () => this.callbacks.onToggleBadges());
    this.topbar.querySelector('#btn-lang').addEventListener('click', () => this.callbacks.onToggleLang());
    this.topbar.querySelector('#btn-tutorial').addEventListener('click', () => this.callbacks.onOpenTutorial());
    this.topbar.querySelector('#btn-pause').addEventListener('click', () => this.callbacks.onPause());
    this.topbar.querySelector('#btn-vr').addEventListener('click', () => this.callbacks.onEnterVr());

    // Left panel
    const l1Is240 = state?.lines?.[0]?.cable_type === 'NAYY_4x240';
    const h1IsEv = state?.houses?.[0]?.vehicle_type === 'ev';
    const gam = sim?.gamification;

    this.leftPanel.innerHTML = `
      <section class="section">
        <h2 class="section-title">${t(lang, 'secPerspective')}</h2>
        <div class="grid-2">
          <button type="button" class="btn btn-sm ${view === 'overview' ? 'btn-active' : ''}" data-view="overview">${t(lang, 'viewOverview')}</button>
          <button type="button" class="btn btn-sm ${view === 'street' ? 'btn-active' : ''}" data-view="street">${t(lang, 'viewStreet')}</button>
          <button type="button" class="btn btn-sm ${view === 'trafo' ? 'btn-active' : ''}" data-view="trafo">${t(lang, 'viewTrafo')}</button>
          <button type="button" class="btn btn-sm ${view === 'house1' ? 'btn-active' : ''}" data-view="house1">${t(lang, 'viewHouse1')}</button>
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">${t(lang, 'secScenario')}</h2>
        <div class="grid-2">
          <button type="button" class="btn btn-sm ${state?.density === 'urban' ? 'btn-active' : ''}" id="btn-urban">${t(lang, 'urban')}</button>
          <button type="button" class="btn btn-sm ${state?.density === 'rural' ? 'btn-active' : ''}" id="btn-rural">${t(lang, 'rural')}</button>
        </div>
        <div class="field-row">
          <label for="sel-climate">${t(lang, 'climateLabel')}</label>
          <select class="select-compact" id="sel-climate">
            <option value="rheinland" ${(state?.climate_region || 'rheinland') === 'rheinland' ? 'selected' : ''}>${t(lang, 'climateRhein')}</option>
            <option value="mittelgebirge" ${state?.climate_region === 'mittelgebirge' ? 'selected' : ''}>${t(lang, 'climateMittel')}</option>
            <option value="sued" ${state?.climate_region === 'sued' ? 'selected' : ''}>${t(lang, 'climateSued')}</option>
          </select>
        </div>
        <button type="button" class="btn ${radarEnabled ? 'btn-primary' : ''}" id="btn-radar">${radarEnabled ? t(lang, 'radarOn') : t(lang, 'radarOff')}</button>
        <div class="radar-legend">
          <span class="legend-item"><span class="swatch" style="background:#22c55e"></span>${t(lang, 'legendPower')}</span>
          <span class="legend-item"><span class="swatch" style="background:#f97316"></span>${t(lang, 'legendHeat')} (VL)</span>
          <span class="legend-item"><span class="swatch" style="background:#2563eb"></span>${t(lang, 'legendHeat')} (RL)</span>
          <span class="legend-item"><span class="swatch" style="background:#eab308"></span>${t(lang, 'legendGas')}</span>
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">${t(lang, 'secDemo')}</h2>
        <button type="button" class="btn btn-sm" id="btn-demo-cable">${l1Is240 ? t(lang, 'demoCableBtn240') : t(lang, 'demoCableBtn150')}</button>
        <button type="button" class="btn btn-sm" id="btn-demo-ev">${h1IsEv ? t(lang, 'demoEvBtnEv') : t(lang, 'demoEvBtnIce')}</button>
        <button type="button" class="btn btn-sm" id="btn-reset">${t(lang, 'resetBtn')}</button>
      </section>

      <section class="section">
        <h2 class="section-title"><span>${t(lang, 'secGamification')}</span><span>${gam ? gam.score : 0}/100</span></h2>
        <div class="score-bar">
          <span class="muted">${t(lang, 'scoreLabel')}</span>
          <progress max="100" value="${gam ? gam.score : 0}"></progress>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px" id="missions-box"></div>
      </section>
    `;

    this.leftPanel.querySelectorAll('[data-view]').forEach((b) => {
      b.addEventListener('click', () => this.callbacks.onSetView(b.dataset.view));
    });
    this.leftPanel.querySelector('#btn-urban').addEventListener('click', () => this.callbacks.onPatch('grid', 'grid', { density: 'urban' }));
    this.leftPanel.querySelector('#btn-rural').addEventListener('click', () => this.callbacks.onPatch('grid', 'grid', { density: 'rural' }));
    this.leftPanel.querySelector('#sel-climate').addEventListener('change', (e) => this.callbacks.onPatch('grid', 'grid', { climate_region: e.target.value }));
    this.leftPanel.querySelector('#btn-radar').addEventListener('click', () => this.callbacks.onToggleRadar());
    this.leftPanel.querySelector('#btn-demo-cable').addEventListener('click', () => {
      this.callbacks.onPatch('line', 'line_1', { cable_type: l1Is240 ? 'NAYY_4x150' : 'NAYY_4x240' });
    });
    this.leftPanel.querySelector('#btn-demo-ev').addEventListener('click', () => {
      this.callbacks.onPatch('house', 'house_1', { vehicle_type: h1IsEv ? 'ice' : 'ev' });
    });
    this.leftPanel.querySelector('#btn-reset').addEventListener('click', () => this.callbacks.onReset());

    const mBox = this.leftPanel.querySelector('#missions-box');
    if (gam?.missions) {
      gam.missions.forEach((m) => {
        const div = document.createElement('div');
        div.className = `mission-item${m.completed ? ' done' : ''}`;
        div.innerHTML = `
          <div class="mission-head"><span>${de ? m.title_de : m.title_en}</span><span>${m.completed ? '✓' : '○'}</span></div>
          <div class="mission-desc">${de ? m.desc_de : m.desc_en}</div>
          <div class="mission-prog">${m.progress}</div>
        `;
        mBox.appendChild(div);
      });
    }

    // Right panel
    this.rightPanel.innerHTML = `
      <section class="section" id="inspector-section"></section>

      <section class="section">
        <h2 class="section-title">${t(lang, 'secNodes')}</h2>
        <div class="grid-2" id="nodes-grid"></div>
      </section>

      <section class="section">
        <h2 class="section-title">${t(lang, 'alertsTitle')}</h2>
        <div class="alert-list" id="alerts-box"></div>
      </section>

      <section class="section">
        <h2 class="section-title">${t(lang, 'secChart')}</h2>
        <div id="chart-24h-wrap">${render24hSvg(sim, state?.hour ?? 18)}</div>
      </section>

      <section class="section">
        <h2 class="section-title">${t(lang, 'secEconomics')}</h2>
        <div class="grid-2" id="econ-grid"></div>
        <div class="grid-2">
          <button type="button" class="btn btn-sm" id="btn-save-base">${t(lang, 'compareSave')}</button>
          <button type="button" class="btn btn-sm" id="btn-clear-base" ${baseline ? '' : 'disabled'}>${t(lang, 'compareClear')}</button>
        </div>
        <div id="compare-box"></div>
        <div class="grid-2">
          <button type="button" class="btn btn-sm btn-primary" id="btn-pdf">${t(lang, 'exportPdf')}</button>
          <button type="button" class="btn btn-sm" id="btn-xlsx">${t(lang, 'exportXlsx')}</button>
        </div>
      </section>
    `;

    renderInspector(this.rightPanel.querySelector('#inspector-section'), {
      state,
      sim,
      selected,
      lang,
      onPatch: this.callbacks.onPatch,
    });

    const nodesGrid = this.rightPanel.querySelector('#nodes-grid');
    if (sim?.snapshot?.nodes) {
      ['K1', 'K2', 'K3', 'K4'].forEach((nid) => {
        const n = sim.snapshot.nodes[nid];
        const card = document.createElement('div');
        card.className = `kpi-card ${n.status}`;
        card.innerHTML = `
          <div class="kpi-label">${de ? n.label_de : n.label_en}</div>
          <div class="kpi-value">${n.voltage_v.toFixed(1)} V</div>
          <div class="kpi-sub">ΔU ${n.delta_u_pct >= 0 ? '+' : ''}${n.delta_u_pct.toFixed(1)}% · ${n.load_pct.toFixed(0)}%</div>
        `;
        nodesGrid.appendChild(card);
      });
    }

    const alertsBox = this.rightPanel.querySelector('#alerts-box');
    const alerts = sim?.snapshot?.alerts || [];
    if (alerts.length === 0) {
      alertsBox.innerHTML = `<div class="muted" style="color:#86efac">${t(lang, 'noAlerts')}</div>`;
    } else {
      alerts.slice(0, 5).forEach((al) => {
        const div = document.createElement('div');
        div.className = `alert-item ${al.level}`;
        div.textContent = de ? al.message_de : al.message_en;
        alertsBox.appendChild(div);
      });
    }

    const econGrid = this.rightPanel.querySelector('#econ-grid');
    if (sim?.weekly_balance && sim?.economics) {
      const wk = sim.weekly_balance;
      const ec = sim.economics;
      const items = [
        [t(lang, 'weeklyCons'), `${wk.consumption_kwh.toLocaleString('de-DE')} kWh`],
        [t(lang, 'weeklyPv'), `${wk.pv_generation_kwh.toLocaleString('de-DE')} kWh`],
        [t(lang, 'autarky'), `${wk.autarky_pct.toFixed(1)} %`],
        [t(lang, 'co2Saved'), `${wk.co2_saved_kg.toLocaleString('de-DE')} kg`],
        [t(lang, 'capexGrid'), `${ec.capex_grid_eur.toLocaleString('de-DE')} €`],
        [t(lang, 'savings'), `${ec.savings_vs_copper_eur.toLocaleString('de-DE')} €`],
      ];
      items.forEach(([k, v]) => {
        const c = document.createElement('div');
        c.className = 'kpi-card';
        c.innerHTML = `<div class="kpi-label">${k}</div><div class="kpi-sub" style="font-weight:700;color:#f8fafc">${v}</div>`;
        econGrid.appendChild(c);
      });
    }

    this.rightPanel.querySelector('#btn-save-base').addEventListener('click', () => this.callbacks.onSaveBaseline());
    this.rightPanel.querySelector('#btn-clear-base').addEventListener('click', () => this.callbacks.onClearBaseline());
    if (baseline && sim) {
      const cb = this.rightPanel.querySelector('#compare-box');
      const dLoad = (sim.gamification.kpis.max_line_load_pct - baseline.maxLoad).toFixed(1);
      const dDu = (sim.gamification.kpis.max_abs_delta_u_pct - baseline.maxDu).toFixed(2);
      const dCapex = Math.round(sim.economics.capex_grid_eur - baseline.capex);
      const dScore = sim.gamification.score - baseline.score;
      const fmt = (v, u) => `${Number(v) > 0 ? '+' : ''}${v}${u}`;
      cb.innerHTML = `<div class="kpi-card" style="font-size:10.5px"><strong>${t(lang, 'compareTitle')}</strong><br>Max-Last: ${fmt(dLoad, '%')} · ΔU: ${fmt(dDu, '%')} · CAPEX: ${fmt(dCapex.toLocaleString('de-DE'), ' €')} · Score: ${fmt(dScore, '')}</div>`;
    }
    this.rightPanel.querySelector('#btn-pdf').addEventListener('click', () => this.callbacks.onExport('pdf'));
    this.rightPanel.querySelector('#btn-xlsx').addEventListener('click', () => this.callbacks.onExport('xlsx'));

    // Bottom timeline bar
    const hr = state?.hour ?? 18;
    const dayType = state?.day_type ?? 'winter_workday';
    this.timelineBar.innerHTML = `
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <button type="button" class="btn btn-sm ${dayType === 'winter_workday' ? 'btn-active' : ''}" data-day="winter_workday">${t(lang, 'dayWinter')}</button>
        <button type="button" class="btn btn-sm ${dayType === 'summer_sunday' ? 'btn-active' : ''}" data-day="summer_sunday">${t(lang, 'daySummer')}</button>
        <button type="button" class="btn btn-sm ${dayType === 'transition_workday' ? 'btn-active' : ''}" data-day="transition_workday">${t(lang, 'dayTransition')}</button>
        <button type="button" class="btn btn-sm ${hr === 20 ? 'btn-active' : ''}" id="btn-cyber-dusk">Cyber-Dusk (20:00)</button>
      </div>
      <button type="button" class="btn btn-sm btn-primary" id="btn-play">${playing ? t(lang, 'pause') : t(lang, 'play')}</button>
      <div class="timeline-slider-wrap">
        <input type="range" id="hour-slider" min="0" max="23" step="1" value="${hr}" aria-label="Hour of day" />
        <span class="hour-badge" id="hour-badge">${String(hr).padStart(2, '0')}:00</span>
      </div>
    `;

    this.timelineBar.querySelectorAll('[data-day]').forEach((b) => {
      b.addEventListener('click', () => this.callbacks.onTime(hr, b.dataset.day));
    });
    this.timelineBar.querySelector('#btn-cyber-dusk').addEventListener('click', () => {
      this.callbacks.onTime(20, 'transition_workday');
    });
    this.timelineBar.querySelector('#btn-play').addEventListener('click', () => this.callbacks.onTogglePlay());
    const slider = this.timelineBar.querySelector('#hour-slider');
    const badge = this.timelineBar.querySelector('#hour-badge');
    slider.addEventListener('input', () => {
      badge.textContent = `${String(slider.value).padStart(2, '0')}:00`;
    });
    slider.addEventListener('change', () => this.callbacks.onTime(Number(slider.value), dayType));
  }
}
