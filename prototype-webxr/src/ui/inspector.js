import { t } from '../i18n.js';
import { MATH_ROOMS } from '../scene/mathSpaces.js';

function renderHouse24hSvg(series, currentHour) {
  if (!series || series.length === 0) return '';
  const w = 276;
  const h = 76;
  const maxVal = Math.max(12, ...series.flatMap((p) => [p.pv_kw || 0, p.hp_kw || 0, p.ev_kw || 0]));
  const pathOf = (key) => series.map((pt, i) => {
    const x = 18 + (i / 23) * (w - 24);
    const y = h - 12 - (Math.max(0, pt[key] || 0) / maxVal) * (h - 20);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const cx = (18 + (currentHour / 23) * (w - 24)).toFixed(1);
  return `
    <svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Object 24h profile">
      <rect width="${w}" height="${h}" rx="6" fill="#0b1220"/>
      <line x1="18" y1="${h - 12}" x2="${w - 6}" y2="${h - 12}" stroke="rgba(148,163,184,0.28)" stroke-width="1"/>
      <path d="${pathOf('pv_kw')}" fill="none" stroke="#facc15" stroke-width="2" stroke-linejoin="round"/>
      <path d="${pathOf('hp_kw')}" fill="none" stroke="#f97316" stroke-width="2" stroke-linejoin="round"/>
      <path d="${pathOf('ev_kw')}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/>
      <line x1="${cx}" y1="4" x2="${cx}" y2="${h - 12}" stroke="rgba(248,250,252,0.55)" stroke-width="1.2"/>
      <text x="20" y="11" fill="#facc15" font-size="9" font-family="system-ui">PV</text>
      <text x="38" y="11" fill="#f97316" font-size="9" font-family="system-ui">WP</text>
      <text x="58" y="11" fill="#38bdf8" font-size="9" font-family="system-ui">EV</text>
      <text x="18" y="${h - 2}" fill="#94a3b8" font-size="8.5" font-family="system-ui">0h</text>
      <text x="${w / 2 - 4}" y="${h - 2}" fill="#94a3b8" font-size="8.5" font-family="system-ui">12h</text>
      <text x="${w - 22}" y="${h - 2}" fill="#94a3b8" font-size="8.5" font-family="system-ui">23h</text>
    </svg>
  `;
}

/**
 * Context-sensitive inspector panel for buildings (H1–H6), substation, cables and public charger.
 */
export function renderInspector(container, { state, sim, selected, lang, onPatch, onEnterWorld }) {
  container.innerHTML = '';
  const title = document.createElement('h2');
  title.className = 'section-title';
  title.textContent = t(lang, 'secInspector');
  container.appendChild(title);

  if (!state || !selected) {
    const hint = document.createElement('p');
    hint.className = 'muted';
    hint.style.margin = '0';
    hint.textContent = t(lang, 'inspectorHint');
    container.appendChild(hint);
    return;
  }

  const addSelect = (label, options, value, onChange) => {
    const row = document.createElement('div');
    row.className = 'field-row';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const sel = document.createElement('select');
    sel.className = 'select-compact';
    options.forEach(([val, txt]) => {
      const opt = document.createElement('option');
      opt.value = String(val);
      opt.textContent = txt;
      if (String(val) === String(value)) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', () => onChange(sel.value));
    row.append(lbl, sel);
    container.appendChild(row);
  };

  const addCheck = (label, checked, onChange) => {
    const lbl = document.createElement('label');
    lbl.className = 'checkbox-row';
    const inp = document.createElement('input');
    inp.type = 'checkbox';
    inp.checked = Boolean(checked);
    inp.addEventListener('change', () => onChange(inp.checked));
    const span = document.createElement('span');
    span.textContent = label;
    lbl.append(inp, span);
    container.appendChild(lbl);
  };

  if (selected.targetType === 'house') {
    const h = state.houses.find((x) => x.id === selected.targetId);
    if (!h) return;
    const head = document.createElement('div');
    head.style.fontWeight = '700';
    head.textContent = `${lang === 'en' ? h.name_en : h.name} · ${h.building_type}`;
    container.appendChild(head);

    addCheck(t(lang, 'renovation'), h.renovated, (v) => onPatch('house', h.id, { renovated: v }));
    addSelect(t(lang, 'heatPump'), [['0', '0 kW'], ['6', '6 kW'], ['12', '12 kW']], h.heat_pump_kw, (v) => onPatch('house', h.id, { heat_pump_kw: Number(v) }));
    addCheck(t(lang, 'flex14a'), h.hp_flex_14a, (v) => onPatch('house', h.id, { hp_flex_14a: v }));
    addSelect(t(lang, 'pv'), [['0', '0 kWp'], ['10', '10 kWp'], ['20', '20 kWp']], h.pv_kwp, (v) => onPatch('house', h.id, { pv_kwp: Number(v) }));
    addSelect(t(lang, 'battery'), [['0', '0 kWh'], ['10', '10 kWh'], ['20', '20 kWh']], h.battery_kwh, (v) => onPatch('house', h.id, { battery_kwh: Number(v) }));
    addSelect(t(lang, 'vehicle'), [['ice', t(lang, 'ice')], ['ev', t(lang, 'ev')]], h.vehicle_type, (v) => onPatch('house', h.id, { vehicle_type: v }));
    addSelect(t(lang, 'wallbox'), [['0', '0 kW'], ['11', '11 kW'], ['22', '22 kW']], h.wallbox_kw, (v) => onPatch('house', h.id, { wallbox_kw: Number(v) }));
    addCheck(t(lang, 'smartCharge'), h.smart_charging, (v) => onPatch('house', h.id, { smart_charging: v }));

    const hSeries = sim?.houses_timeseries_24h?.[h.id];
    if (hSeries) {
      const lbl = document.createElement('div');
      lbl.className = 'muted';
      lbl.style.marginTop = '4px';
      lbl.textContent = t(lang, 'houseChartTitle');
      container.appendChild(lbl);
      const wrap = document.createElement('div');
      wrap.innerHTML = renderHouse24hSvg(hSeries, state.hour ?? 18);
      container.appendChild(wrap);
    }

    const mathRoom = MATH_ROOMS.find((r) => r.houseId === h.id);
    if (mathRoom && onEnterWorld) {
      const portalBtn = document.createElement('button');
      portalBtn.type = 'button';
      portalBtn.className = 'btn portal-btn';
      portalBtn.style.marginTop = '6px';
      portalBtn.style.borderColor = mathRoom.color;
      portalBtn.innerHTML = `🌀 ${lang === 'en' ? `Enter Math Space: ${mathRoom.shortEn}` : `Mathe-Raum betreten: ${mathRoom.shortDe}`}`;
      portalBtn.addEventListener('click', () => onEnterWorld(mathRoom.id));
      container.appendChild(portalBtn);
    }
  } else if (selected.targetType === 'trafo') {
    const tr = state.trafo;
    const head = document.createElement('div');
    head.style.fontWeight = '700';
    head.textContent = lang === 'en' ? 'Substation (Walk-in)' : 'Trafostation (begehbar)';
    container.appendChild(head);

    addSelect(t(lang, 'trafoSize'), [['400', '400 kVA'], ['630', '630 kVA']], tr.rated_kva, (v) => onPatch('trafo', 'trafo_1', { rated_kva: Number(v) }));
    addCheck(t(lang, 'ront'), tr.ront_enabled, (v) => onPatch('trafo', 'trafo_1', { ront_enabled: v }));
    addSelect(t(lang, 'tap'), [['-2', '-2.0%'], ['-1', '-1.0%'], ['0', '0.0%'], ['1', '+1.0%'], ['2', '+2.0%']], tr.tap_percent, (v) => onPatch('trafo', 'trafo_1', { tap_percent: Number(v) }));
  } else if (selected.targetType === 'line') {
    const ln = state.lines.find((x) => x.id === selected.targetId);
    if (!ln) return;
    const head = document.createElement('div');
    head.style.fontWeight = '700';
    head.textContent = ln.label;
    container.appendChild(head);

    addSelect(t(lang, 'cableType'), [['NAYY_4x150', 'NAYY 4x150 mm² (275 A)'], ['NAYY_4x240', 'NAYY 4x240 mm² (364 A)']], ln.cable_type, (v) => onPatch('line', ln.id, { cable_type: v }));
  } else if (selected.targetType === 'charger') {
    const pub = state.public_charger;
    const head = document.createElement('div');
    head.style.fontWeight = '700';
    head.textContent = lang === 'en' ? pub.label_en : pub.label;
    container.appendChild(head);

    addSelect(t(lang, 'activeEvs'), [['0', '0'], ['1', '1'], ['2', '2']], pub.active_evs, (v) => onPatch('charger', pub.id, { active_evs: Number(v) }));
    addSelect(t(lang, 'portKw'), [['11', '11 kW'], ['22', '22 kW']], pub.port_kw, (v) => onPatch('charger', pub.id, { port_kw: Number(v) }));
    addCheck(t(lang, 'loadMgmt'), pub.load_management, (v) => onPatch('charger', pub.id, { load_management: v }));
  }
}
