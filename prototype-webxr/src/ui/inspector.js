import { t } from '../i18n.js';

/**
 * Context-sensitive inspector panel for buildings (H1–H6), substation, cables and public charger.
 */
export function renderInspector(container, { state, selected, lang, onPatch }) {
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
