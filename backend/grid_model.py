"""Physically plausible 400V low-voltage distribution grid simulation model.

Designed as a realistic reference backend for interactive VR & desktop
distribution grid simulations ("Energiewende in elektrischen Verteilnetzen").
"""

from __future__ import annotations

import copy
import math
from typing import Any, Dict, List, Tuple

CABLE_TYPES: Dict[str, Dict[str, Any]] = {
    "NAYY_4x150": {
        "label": "NAYY 4x150 mm²",
        "r_ohm_km": 0.206,
        "x_ohm_km": 0.080,
        "i_max_a": 275.0,
        "cost_eur_m": 185.0,
    },
    "NAYY_4x240": {
        "label": "NAYY 4x240 mm²",
        "r_ohm_km": 0.125,
        "x_ohm_km": 0.078,
        "i_max_a": 364.0,
        "cost_eur_m": 255.0,
    },
}

DENSITY_LENGTHS_M: Dict[str, Dict[str, float]] = {
    "urban": {"line_1": 55.0, "line_2": 50.0, "line_3": 50.0},
    "rural": {"line_1": 115.0, "line_2": 105.0, "line_3": 100.0},
}

DAY_TYPES = ("winter_workday", "summer_sunday", "transition_workday")

CLIMATE_REGIONS: Dict[str, Dict[str, float]] = {
    "rheinland": {"hp_factor": 1.0, "pv_factor": 1.0},
    "mittelgebirge": {"hp_factor": 1.18, "pv_factor": 0.92},
    "sued": {"hp_factor": 0.94, "pv_factor": 1.16},
}

# Normalized 24-hour curves (0..23)
HH_PROFILE = [
    0.34, 0.30, 0.28, 0.28, 0.32, 0.45,
    0.68, 0.85, 0.78, 0.70, 0.68, 0.76,
    0.82, 0.72, 0.66, 0.70, 0.84, 0.98,
    1.00, 0.94, 0.82, 0.68, 0.52, 0.40,
]

PV_CURVES: Dict[str, List[float]] = {
    "winter_workday": [
        0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
        0.0, 0.0, 0.04, 0.14, 0.24, 0.30,
        0.32, 0.28, 0.18, 0.06, 0.0, 0.0,
        0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    ],
    "summer_sunday": [
        0.0, 0.0, 0.0, 0.0, 0.0, 0.05,
        0.18, 0.36, 0.55, 0.73, 0.86, 0.95,
        0.98, 0.96, 0.88, 0.74, 0.56, 0.36,
        0.16, 0.04, 0.0, 0.0, 0.0, 0.0,
    ],
    "transition_workday": [
        0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
        0.02, 0.14, 0.32, 0.50, 0.64, 0.72,
        0.74, 0.68, 0.54, 0.36, 0.16, 0.03,
        0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    ],
}

HP_CURVES: Dict[str, List[float]] = {
    "winter_workday": [
        0.78, 0.76, 0.75, 0.76, 0.82, 0.95,
        1.00, 0.96, 0.84, 0.76, 0.72, 0.70,
        0.70, 0.72, 0.78, 0.88, 0.98, 1.00,
        0.98, 0.94, 0.88, 0.84, 0.80, 0.78,
    ],
    "summer_sunday": [
        0.08, 0.07, 0.06, 0.06, 0.07, 0.10,
        0.14, 0.12, 0.08, 0.06, 0.06, 0.08,
        0.10, 0.08, 0.07, 0.08, 0.10, 0.14,
        0.16, 0.14, 0.12, 0.10, 0.09, 0.08,
    ],
    "transition_workday": [
        0.42, 0.40, 0.39, 0.40, 0.46, 0.56,
        0.62, 0.56, 0.44, 0.36, 0.34, 0.34,
        0.35, 0.36, 0.40, 0.48, 0.58, 0.62,
        0.60, 0.54, 0.50, 0.46, 0.44, 0.42,
    ],
}

EV_UNCONTROLLED = [
    0.10, 0.06, 0.04, 0.04, 0.04, 0.08,
    0.18, 0.22, 0.14, 0.10, 0.10, 0.12,
    0.16, 0.18, 0.22, 0.38, 0.68, 0.95,
    1.00, 0.88, 0.64, 0.40, 0.24, 0.15,
]

EV_SMART = [
    0.68, 0.72, 0.66, 0.54, 0.32, 0.16,
    0.10, 0.10, 0.18, 0.28, 0.38, 0.46,
    0.50, 0.46, 0.36, 0.28, 0.24, 0.26,
    0.28, 0.26, 0.24, 0.32, 0.48, 0.60,
]

UN_LINE_V = 400.0
SQRT3 = math.sqrt(3.0)
COS_PHI_LOAD = 0.95
TAN_PHI_LOAD = math.tan(math.acos(COS_PHI_LOAD))


def create_default_state(
    density: str = "urban",
    day_type: str = "winter_workday",
    hour: int = 18,
    climate_region: str = "rheinland",
) -> Dict[str, Any]:
    """Return a clean, realistic initial distribution grid state.

    The default winter evening state is intentionally near the warning threshold
    so switching an ICE car to an EV or adding heat pumps visibly triggers warnings,
    while upgrading NAYY 4x150 -> 4x240, enabling rONT or §14a flex clears them.
    """
    if density not in DENSITY_LENGTHS_M:
        density = "urban"
    if day_type not in DAY_TYPES:
        day_type = "winter_workday"
    if climate_region not in CLIMATE_REGIONS:
        climate_region = "rheinland"
    hour = max(0, min(23, int(hour)))

    return {
        "density": density,
        "day_type": day_type,
        "climate_region": climate_region,
        "hour": hour,
        "trafo": {
            "id": "trafo_1",
            "rated_kva": 400,
            "ront_enabled": False,
            "tap_percent": 0.0,
        },
        "lines": [
            {
                "id": "line_1",
                "label": "L1 (Trafo → KVS)",
                "from_node": "K1",
                "to_node": "K2",
                "cable_type": "NAYY_4x150",
            },
            {
                "id": "line_2",
                "label": "L2 (KVS → Mitte)",
                "from_node": "K2",
                "to_node": "K3",
                "cable_type": "NAYY_4x150",
            },
            {
                "id": "line_3",
                "label": "L3 (Mitte → Strangende)",
                "from_node": "K3",
                "to_node": "K4",
                "cable_type": "NAYY_4x150",
            },
        ],
        "houses": [
            {
                "id": "house_1",
                "name": "Haus 1 (Musterhaus, begehbar)",
                "name_en": "House 1 (Walk-in Demo)",
                "building_type": "EFH",
                "base_load_kw": 7.0,
                "segment": "line_1",
                "renovated": False,
                "heat_pump_kw": 6,
                "hp_flex_14a": False,
                "pv_kwp": 10,
                "battery_kwh": 10,
                "vehicle_type": "ice",
                "wallbox_kw": 22,
                "smart_charging": False,
            },
            {
                "id": "house_2",
                "name": "Haus 2 (Mehrfamilienhaus)",
                "name_en": "House 2 (Apartment Block)",
                "building_type": "MFH",
                "base_load_kw": 18.0,
                "segment": "line_1",
                "renovated": False,
                "heat_pump_kw": 12,
                "hp_flex_14a": False,
                "pv_kwp": 20,
                "battery_kwh": 0,
                "vehicle_type": "ev",
                "wallbox_kw": 11,
                "smart_charging": False,
            },
            {
                "id": "house_3",
                "name": "Haus 3 (Doppelhaus)",
                "name_en": "House 3 (Semi-Detached)",
                "building_type": "DHH",
                "base_load_kw": 10.0,
                "segment": "line_2",
                "renovated": True,
                "heat_pump_kw": 6,
                "hp_flex_14a": False,
                "pv_kwp": 10,
                "battery_kwh": 10,
                "vehicle_type": "ev",
                "wallbox_kw": 11,
                "smart_charging": False,
            },
            {
                "id": "house_4",
                "name": "Haus 4 (Altbau)",
                "name_en": "House 4 (Older Building)",
                "building_type": "Altbau",
                "base_load_kw": 12.0,
                "segment": "line_2",
                "renovated": False,
                "heat_pump_kw": 6,
                "hp_flex_14a": False,
                "pv_kwp": 0,
                "battery_kwh": 0,
                "vehicle_type": "ice",
                "wallbox_kw": 11,
                "smart_charging": False,
            },
            {
                "id": "house_5",
                "name": "Haus 5 (Reihenhaus)",
                "name_en": "House 5 (Townhouse)",
                "building_type": "Reihenhaus",
                "base_load_kw": 11.0,
                "segment": "line_3",
                "renovated": False,
                "heat_pump_kw": 6,
                "hp_flex_14a": False,
                "pv_kwp": 10,
                "battery_kwh": 0,
                "vehicle_type": "ev",
                "wallbox_kw": 11,
                "smart_charging": False,
            },
            {
                "id": "house_6",
                "name": "Haus 6 (Mischbau)",
                "name_en": "House 6 (Mixed-Use)",
                "building_type": "Mischbau",
                "base_load_kw": 15.0,
                "segment": "line_3",
                "renovated": False,
                "heat_pump_kw": 12,
                "hp_flex_14a": False,
                "pv_kwp": 10,
                "battery_kwh": 0,
                "vehicle_type": "ev",
                "wallbox_kw": 11,
                "smart_charging": False,
            },
        ],
        "public_charger": {
            "id": "charger_pub_1",
            "label": "Öffentl. Ladesäule",
            "label_en": "Public Charger",
            "active_evs": 1,
            "port_kw": 22,
            "load_management": False,
        },
    }


def _snap_enum(val: Any, allowed: Tuple[Any, ...], fallback: Any) -> Any:
    return val if val in allowed else fallback


def apply_state_patch(state: Dict[str, Any], patch: Dict[str, Any]) -> Tuple[Dict[str, Any], str, str]:
    """Apply a compact event-based state patch and return (new_state, summary_de, summary_en)."""
    new_state = copy.deepcopy(state)
    target_type = str(patch.get("target_type", ""))
    target_id = str(patch.get("target_id", ""))
    changes = patch.get("changes", {})
    if not isinstance(changes, dict):
        raise ValueError("patch.changes must be a JSON object")

    notes_de: List[str] = []
    notes_en: List[str] = []

    if target_type == "grid":
        if "density" in changes:
            val = _snap_enum(changes["density"], ("urban", "rural"), new_state["density"])
            new_state["density"] = val
            notes_de.append("Bebauung: städtisch" if val == "urban" else "Bebauung: ländlich")
            notes_en.append(f"Density: {val}")
        if "day_type" in changes:
            val = _snap_enum(changes["day_type"], DAY_TYPES, new_state["day_type"])
            new_state["day_type"] = val
            day_de = {
                "winter_workday": "Winter-Werktag",
                "summer_sunday": "Sommer-Sonntag",
                "transition_workday": "Übergangs-Werktag",
            }[val]
            notes_de.append(f"Tag: {day_de}")
            notes_en.append(f"Day: {val}")
        if "climate_region" in changes:
            val = _snap_enum(
                changes["climate_region"],
                tuple(CLIMATE_REGIONS.keys()),
                new_state.get("climate_region", "rheinland"),
            )
            new_state["climate_region"] = val
            reg_de = {
                "rheinland": "Rheinland",
                "mittelgebirge": "Mittelgebirge",
                "sued": "Süddeutschland",
            }[val]
            notes_de.append(f"Klimaregion: {reg_de}")
            notes_en.append(f"Climate: {val}")
        if "hour" in changes:
            h = max(0, min(23, int(changes["hour"])))
            new_state["hour"] = h
            notes_de.append(f"Uhrzeit: {h:02d}:00")
            notes_en.append(f"Hour: {h:02d}:00")
        if not notes_de:
            raise ValueError("No valid grid fields in patch.changes")

    elif target_type == "trafo":
        tr = new_state["trafo"]
        if "rated_kva" in changes:
            kva = int(changes["rated_kva"])
            tr["rated_kva"] = 630 if kva >= 500 else 400
            notes_de.append(f"Trafo: {tr['rated_kva']} kVA")
            notes_en.append(f"Transformer: {tr['rated_kva']} kVA")
        if "ront_enabled" in changes:
            tr["ront_enabled"] = bool(changes["ront_enabled"])
            notes_de.append("rONT: ein" if tr["ront_enabled"] else "rONT: aus")
            notes_en.append(f"rONT: {'on' if tr['ront_enabled'] else 'off'}")
        if "tap_percent" in changes:
            raw = float(changes["tap_percent"])
            snapped = round(max(-2.0, min(2.0, raw)) * 2.0) / 2.0
            tr["tap_percent"] = snapped
            notes_de.append(f"Stufe: {snapped:+.1f}%")
            notes_en.append(f"Tap: {snapped:+.1f}%")
        if not notes_de:
            raise ValueError("No valid trafo fields in patch.changes")

    elif target_type == "line":
        line = next((ln for ln in new_state["lines"] if ln["id"] == target_id), None)
        if not line:
            raise ValueError(f"Unknown line target_id: {target_id}")
        if "cable_type" in changes:
            ct = _snap_enum(changes["cable_type"], tuple(CABLE_TYPES.keys()), line["cable_type"])
            line["cable_type"] = ct
            notes_de.append(f"{line['id'].upper()}: {CABLE_TYPES[ct]['label']}")
            notes_en.append(f"{line['id'].upper()}: {CABLE_TYPES[ct]['label']}")
        if not notes_de:
            raise ValueError("No valid line fields in patch.changes")

    elif target_type == "house":
        house = next((h for h in new_state["houses"] if h["id"] == target_id), None)
        if not house:
            raise ValueError(f"Unknown house target_id: {target_id}")
        h_label = house["id"].replace("house_", "H")
        if "renovated" in changes:
            house["renovated"] = bool(changes["renovated"])
            notes_de.append(f"{h_label} saniert: {'ja' if house['renovated'] else 'nein'}")
            notes_en.append(f"{h_label} renovated: {'yes' if house['renovated'] else 'no'}")
        if "heat_pump_kw" in changes:
            val = int(changes["heat_pump_kw"])
            house["heat_pump_kw"] = _snap_enum(val, (0, 6, 12), house["heat_pump_kw"])
            notes_de.append(f"{h_label} WP: {house['heat_pump_kw']} kW")
            notes_en.append(f"{h_label} HP: {house['heat_pump_kw']} kW")
        if "hp_flex_14a" in changes:
            house["hp_flex_14a"] = bool(changes["hp_flex_14a"])
            notes_de.append(f"{h_label} §14a: {'aktiv' if house['hp_flex_14a'] else 'aus'}")
            notes_en.append(f"{h_label} §14a: {'on' if house['hp_flex_14a'] else 'off'}")
        if "pv_kwp" in changes:
            val = int(changes["pv_kwp"])
            house["pv_kwp"] = _snap_enum(val, (0, 10, 20), house["pv_kwp"])
            notes_de.append(f"{h_label} PV: {house['pv_kwp']} kWp")
            notes_en.append(f"{h_label} PV: {house['pv_kwp']} kWp")
        if "battery_kwh" in changes:
            val = int(changes["battery_kwh"])
            house["battery_kwh"] = _snap_enum(val, (0, 10, 20), house["battery_kwh"])
            notes_de.append(f"{h_label} Speicher: {house['battery_kwh']} kWh")
            notes_en.append(f"{h_label} Battery: {house['battery_kwh']} kWh")
        if "vehicle_type" in changes:
            val = _snap_enum(changes["vehicle_type"], ("ice", "ev"), house["vehicle_type"])
            house["vehicle_type"] = val
            notes_de.append(f"{h_label} Fahrzeug: {'E-Auto' if val == 'ev' else 'Verbrenner'}")
            notes_en.append(f"{h_label} Vehicle: {'EV' if val == 'ev' else 'ICE'}")
        if "wallbox_kw" in changes:
            val = int(changes["wallbox_kw"])
            house["wallbox_kw"] = _snap_enum(val, (0, 11, 22), house["wallbox_kw"])
            notes_de.append(f"{h_label} Wallbox: {house['wallbox_kw']} kW")
            notes_en.append(f"{h_label} Wallbox: {house['wallbox_kw']} kW")
        if "smart_charging" in changes:
            house["smart_charging"] = bool(changes["smart_charging"])
            notes_de.append(f"{h_label} Smart-Laden: {'an' if house['smart_charging'] else 'aus'}")
            notes_en.append(f"{h_label} Smart-Charge: {'on' if house['smart_charging'] else 'off'}")
        if not notes_de:
            raise ValueError("No valid house fields in patch.changes")

    elif target_type == "charger":
        pub = new_state["public_charger"]
        if "active_evs" in changes:
            pub["active_evs"] = max(0, min(2, int(changes["active_evs"])))
            notes_de.append(f"Öff. Ladesäule: {pub['active_evs']} E-Autos")
            notes_en.append(f"Public charger: {pub['active_evs']} EVs")
        if "port_kw" in changes:
            pub["port_kw"] = 22 if int(changes["port_kw"]) >= 16 else 11
            notes_de.append(f"Ladepunkt: {pub['port_kw']} kW")
            notes_en.append(f"Port: {pub['port_kw']} kW")
        if "load_management" in changes:
            pub["load_management"] = bool(changes["load_management"])
            notes_de.append("Lastmgmt: ein" if pub["load_management"] else "Lastmgmt: aus")
            notes_en.append(f"Load mgmt: {'on' if pub['load_management'] else 'off'}")
        if not notes_de:
            raise ValueError("No valid charger fields in patch.changes")

    else:
        raise ValueError(f"Unsupported patch target_type: {target_type}")

    return new_state, ", ".join(notes_de), ", ".join(notes_en)


def _voltage_status(delta_pct: float) -> str:
    ad = abs(delta_pct)
    if ad >= 10.0:
        return "critical"
    if ad >= 6.0:
        return "warning"
    return "ok"


def _load_status(load_pct: float) -> str:
    if load_pct >= 100.0:
        return "critical"
    if load_pct >= 80.0:
        return "warning"
    return "ok"


def _simulate_24h_internal(state: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], Dict[str, float]]:
    density = state["density"]
    day_type = state["day_type"]
    lengths = DENSITY_LENGTHS_M[density]
    trafo_cfg = state["trafo"]
    lines_cfg = state["lines"]
    pub_cfg = state["public_charger"]

    density_factor = 1.0 if density == "urban" else 0.72
    climate_key = state.get("climate_region", "rheinland")
    climate_cfg = CLIMATE_REGIONS.get(climate_key, CLIMATE_REGIONS["rheinland"])
    hp_climate = climate_cfg["hp_factor"]
    pv_climate = climate_cfg["pv_factor"]
    pv_curve = PV_CURVES[day_type]
    hp_curve = HP_CURVES[day_type]

    # Battery SOC state per house (start at 35%)
    soc: Dict[str, float] = {h["id"]: 0.35 * h["battery_kwh"] for h in state["houses"]}

    # Track daily energy totals (kWh)
    e_load_kwh = 0.0
    e_pv_kwh = 0.0
    e_self_kwh = 0.0
    e_export_kwh = 0.0
    e_ev_kwh = 0.0
    e_hp_kwh = 0.0
    peak_load_kw = 0.0
    peak_export_kw = 0.0

    timeseries: List[Dict[str, Any]] = []

    for h in range(24):
        seg_p: Dict[str, float] = {"line_1": 0.0, "line_2": 0.0, "line_3": 0.0}
        seg_q: Dict[str, float] = {"line_1": 0.0, "line_2": 0.0, "line_3": 0.0}
        house_results: Dict[str, Dict[str, Any]] = {}

        total_load_h = 0.0
        total_pv_h = 0.0
        total_ev_h = 0.0
        total_hp_h = 0.0

        # Pre-check raw demand factor for §14a curtailment decisions
        evening_peak = h in (17, 18, 19, 20)

        for house in state["houses"]:
            base_kw = house["base_load_kw"] * density_factor * HH_PROFILE[h]
            # Thermal renovation saves ~35% heating power; climate region scales heating demand
            reno_factor = 0.65 if house["renovated"] else 1.0
            hp_kw = house["heat_pump_kw"] * hp_curve[h] * reno_factor * hp_climate
            if house["hp_flex_14a"] and evening_peak and hp_kw > 4.2:
                # §14a EnWG dims controllable loads smoothly (min. 4.2 kW guaranteed)
                hp_kw = 4.2 + 0.15 * (hp_kw - 4.2)

            ev_kw = 0.0
            if house["vehicle_type"] == "ev" and house["wallbox_kw"] > 0:
                curve = EV_SMART if house["smart_charging"] else EV_UNCONTROLLED
                ev_kw = house["wallbox_kw"] * curve[h]

            pv_kw = house["pv_kwp"] * pv_curve[h] * pv_climate

            raw_demand = base_kw + hp_kw + ev_kw
            net_before_bat = raw_demand - pv_kw

            # Battery dispatch (charge surplus, discharge peak)
            bat_kw = 0.0
            cap = float(house["battery_kwh"])
            if cap > 0:
                max_p = cap * 0.5  # 0.5C inverter limit
                if net_before_bat < 0:
                    charge = min(-net_before_bat, max_p, cap - soc[house["id"]])
                    soc[house["id"]] += charge * 0.94
                    bat_kw = charge  # positive load
                elif net_before_bat > 0:
                    discharge = min(net_before_bat, max_p, soc[house["id"]])
                    soc[house["id"]] -= discharge
                    bat_kw = -discharge  # negative load (supply)

            p_net = net_before_bat + bat_kw
            q_net = abs(raw_demand) * TAN_PHI_LOAD * 0.72 + (-0.08 * pv_kw if pv_kw > 0 else 0.0)

            seg = house["segment"]
            seg_p[seg] += p_net
            seg_q[seg] += q_net

            total_load_h += raw_demand
            total_pv_h += pv_kw
            total_ev_h += ev_kw
            total_hp_h += hp_kw
            self_used = min(raw_demand, pv_kw + max(0.0, -bat_kw))
            e_self_kwh += self_used

            house_results[house["id"]] = {
                "p_net_kw": round(p_net, 2),
                "pv_kw": round(pv_kw, 2),
                "hp_kw": round(hp_kw, 2),
                "ev_kw": round(ev_kw, 2),
                "bat_kw": round(bat_kw, 2),
                "soc_pct": round((soc[house["id"]] / cap) * 100.0, 1) if cap > 0 else 0.0,
            }

        # Public EV charger sits at end node K4 (fed via line_3)
        pub_curve = EV_SMART if pub_cfg["load_management"] else EV_UNCONTROLLED
        pub_raw_kw = pub_cfg["active_evs"] * pub_cfg["port_kw"] * (0.45 + 0.55 * pub_curve[h])
        if pub_cfg["load_management"] and pub_raw_kw > 22.0:
            pub_raw_kw = 22.0 + 0.25 * (pub_raw_kw - 22.0)
        seg_p["line_3"] += pub_raw_kw
        seg_q["line_3"] += pub_raw_kw * 0.18
        total_load_h += pub_raw_kw
        total_ev_h += pub_raw_kw

        # Radial upstream accumulation: L3 -> L2 -> L1
        p_branch = {
            "line_3": seg_p["line_3"],
            "line_2": seg_p["line_2"] + seg_p["line_3"],
            "line_1": seg_p["line_1"] + seg_p["line_2"] + seg_p["line_3"],
        }
        q_branch = {
            "line_3": seg_q["line_3"],
            "line_2": seg_q["line_2"] + seg_q["line_3"],
            "line_1": seg_q["line_1"] + seg_q["line_2"] + seg_q["line_3"],
        }

        # Effective transformer busbar voltage (rONT dynamically regulates ±2.5%)
        base_tap = float(trafo_cfg["tap_percent"])
        if trafo_cfg["ront_enabled"]:
            # Smart OLTC compensates roughly 60% of expected feeder voltage deviation
            est_load_pu = p_branch["line_1"] / float(trafo_cfg["rated_kva"])
            auto_tap = max(-3.5, min(3.5, est_load_pu * 5.2))
            eff_tap = base_tap + auto_tap
        else:
            eff_tap = base_tap

        u_k1 = UN_LINE_V * (1.0 + eff_tap / 100.0)
        node_voltages: Dict[str, float] = {"K1": u_k1}
        line_results: Dict[str, Dict[str, Any]] = {}

        u_prev = u_k1
        for line in lines_cfg:
            lid = line["id"]
            ctype = CABLE_TYPES[line["cable_type"]]
            length_km = lengths[lid] / 1000.0
            p_kw = p_branch[lid]
            q_kvar = q_branch[lid]
            s_kva = math.hypot(p_kw, q_kvar)
            i_amp = (s_kva * 1000.0) / (SQRT3 * max(u_prev, 320.0))
            load_pct = (i_amp / ctype["i_max_a"]) * 100.0

            # 3-phase radial voltage drop: ΔU [V] = sqrt(3) * L_km * (R*P + X*Q) / U_n (with P in kW, U in kV)
            # P > 0 (load) lowers voltage; P < 0 (PV feed-in) raises voltage.
            du_v = (SQRT3 * length_km * (ctype["r_ohm_km"] * p_kw + ctype["x_ohm_km"] * q_kvar)) / (UN_LINE_V / 1000.0)
            u_next = max(320.0, min(480.0, u_prev - du_v))
            node_voltages[line["to_node"]] = u_next
            u_prev = u_next

            line_results[lid] = {
                "id": lid,
                "label": line["label"],
                "cable_type": line["cable_type"],
                "cable_label": ctype["label"],
                "length_m": round(lengths[lid], 1),
                "p_kw": round(p_kw, 2),
                "q_kvar": round(q_kvar, 2),
                "s_kva": round(s_kva, 2),
                "current_a": round(i_amp, 1),
                "i_max_a": ctype["i_max_a"],
                "load_pct": round(load_pct, 1),
                "status": _load_status(load_pct),
                "flow_direction": "reverse" if p_kw < -0.5 else "forward",
            }

        # Transformer summary
        p_tr = p_branch["line_1"]
        q_tr = q_branch["line_1"]
        s_tr = math.hypot(p_tr, q_tr)
        trafo_load_pct = (s_tr / float(trafo_cfg["rated_kva"])) * 100.0
        trafo_status = _load_status(trafo_load_pct)

        # Node summary objects (K1..K4)
        node_powers = {
            "K1": p_tr,
            "K2": p_branch["line_2"],
            "K3": p_branch["line_3"],
            "K4": pub_raw_kw,
        }
        node_currents = {
            "K1": (s_tr * 1000.0) / (SQRT3 * max(u_k1, 320.0)),
            "K2": line_results["line_1"]["current_a"],
            "K3": line_results["line_2"]["current_a"],
            "K4": (pub_raw_kw * 1000.0) / (SQRT3 * max(node_voltages["K4"], 320.0)),
        }
        node_loads = {
            "K1": trafo_load_pct,
            "K2": line_results["line_1"]["load_pct"],
            "K3": line_results["line_2"]["load_pct"],
            "K4": line_results["line_3"]["load_pct"],
        }
        node_labels = {
            "K1": ("K1 · Trafostation", "K1 · Substation"),
            "K2": ("K2 · KVS Mitte", "K2 · Cabinet"),
            "K3": ("K3 · Strangende", "K3 · Feeder End"),
            "K4": ("K4 · Öff. Ladesäule", "K4 · Public Charger"),
        }
        nodes_out: Dict[str, Dict[str, Any]] = {}
        alerts: List[Dict[str, str]] = []

        for nid in ("K1", "K2", "K3", "K4"):
            uv = node_voltages[nid]
            du_pct = ((uv - UN_LINE_V) / UN_LINE_V) * 100.0
            v_status = _voltage_status(du_pct)
            l_status = _load_status(node_loads[nid])
            combined = "critical" if "critical" in (v_status, l_status) else (
                "warning" if "warning" in (v_status, l_status) else "ok"
            )
            nodes_out[nid] = {
                "id": nid,
                "label_de": node_labels[nid][0],
                "label_en": node_labels[nid][1],
                "voltage_v": round(uv, 1),
                "voltage_phase_v": round(uv / SQRT3, 1),
                "delta_u_pct": round(du_pct, 2),
                "current_a": round(node_currents[nid], 1),
                "power_kw": round(node_powers[nid], 2),
                "load_pct": round(node_loads[nid], 1),
                "voltage_status": v_status,
                "load_status": l_status,
                "status": combined,
            }
            if v_status != "ok":
                direction_de = "Überspannung" if du_pct > 0 else "Spannungsfall"
                direction_en = "Overvoltage" if du_pct > 0 else "Voltage drop"
                alerts.append({
                    "level": v_status,
                    "source": nid,
                    "message_de": f"{nid}: {direction_de} ({du_pct:+.1f}% / {uv:.1f} V)",
                    "message_en": f"{nid}: {direction_en} ({du_pct:+.1f}% / {uv:.1f} V)",
                })

        for lid, ldata in line_results.items():
            if ldata["status"] != "ok":
                alerts.append({
                    "level": ldata["status"],
                    "source": lid,
                    "message_de": f"{ldata['label']}: Auslastung {ldata['load_pct']:.0f}% ({ldata['current_a']:.0f} A / {ldata['i_max_a']:.0f} A)",
                    "message_en": f"{ldata['label']}: Load {ldata['load_pct']:.0f}% ({ldata['current_a']:.0f} A / {ldata['i_max_a']:.0f} A)",
                })

        if trafo_status != "ok":
            alerts.append({
                "level": trafo_status,
                "source": "trafo_1",
                "message_de": f"Trafostation: Auslastung {trafo_load_pct:.0f}% ({s_tr:.0f} / {trafo_cfg['rated_kva']} kVA)",
                "message_en": f"Transformer: Load {trafo_load_pct:.0f}% ({s_tr:.0f} / {trafo_cfg['rated_kva']} kVA)",
            })

        # Accumulate daily totals
        e_load_kwh += total_load_h
        e_pv_kwh += total_pv_h
        e_ev_kwh += total_ev_h
        e_hp_kwh += total_hp_h
        if p_tr < 0:
            e_export_kwh += -p_tr
            peak_export_kw = max(peak_export_kw, -p_tr)
        else:
            peak_load_kw = max(peak_load_kw, p_tr)

        max_line_pct = max(l["load_pct"] for l in line_results.values())
        max_abs_du = max(abs(n["delta_u_pct"]) for n in nodes_out.values())

        timeseries.append({
            "hour": h,
            "nodes": nodes_out,
            "lines": line_results,
            "houses": house_results,
            "trafo": {
                "id": "trafo_1",
                "rated_kva": trafo_cfg["rated_kva"],
                "ront_enabled": trafo_cfg["ront_enabled"],
                "effective_tap_pct": round(eff_tap, 2),
                "p_kw": round(p_tr, 2),
                "q_kvar": round(q_tr, 2),
                "s_kva": round(s_tr, 2),
                "load_pct": round(trafo_load_pct, 1),
                "status": trafo_status,
            },
            "public_charger_kw": round(pub_raw_kw, 2),
            "total_load_kw": round(total_load_h, 2),
            "total_pv_kw": round(total_pv_h, 2),
            "max_line_load_pct": round(max_line_pct, 1),
            "max_abs_delta_u_pct": round(max_abs_du, 2),
            "alerts": alerts,
        })

    totals = {
        "e_load_kwh": e_load_kwh,
        "e_pv_kwh": e_pv_kwh,
        "e_self_kwh": e_self_kwh,
        "e_export_kwh": e_export_kwh,
        "e_ev_kwh": e_ev_kwh,
        "e_hp_kwh": e_hp_kwh,
        "peak_load_kw": peak_load_kw,
        "peak_export_kw": peak_export_kw,
    }
    return timeseries, totals


def _compute_economics(state: Dict[str, Any]) -> Dict[str, Any]:
    lengths = DENSITY_LENGTHS_M[state["density"]]
    upgraded_lines = [ln for ln in state["lines"] if ln["cable_type"] == "NAYY_4x240"]
    excavation_m = sum(lengths[ln["id"]] for ln in upgraded_lines)
    total_length_m = sum(lengths.values())

    cable_capex = excavation_m * CABLE_TYPES["NAYY_4x240"]["cost_eur_m"]
    trafo_capex = 0.0
    if state["trafo"]["rated_kva"] == 630:
        trafo_capex += 38000.0
    if state["trafo"]["ront_enabled"]:
        trafo_capex += 18500.0

    flex_count = sum(1 for h in state["houses"] if h["hp_flex_14a"] or h["smart_charging"])
    flex_capex = flex_count * 1200.0 + (2200.0 if state["public_charger"]["load_management"] else 0.0)
    battery_capex = sum(h["battery_kwh"] * 520.0 for h in state["houses"])
    capex_grid_eur = cable_capex + trafo_capex + flex_capex

    # Classic "rip up all streets and lay copper + 630 kVA trafo" baseline
    copper_baseline_eur = total_length_m * CABLE_TYPES["NAYY_4x240"]["cost_eur_m"] + 38000.0
    savings_vs_copper_eur = copper_baseline_eur - capex_grid_eur
    opex_eur_yr = round(capex_grid_eur * 0.018 + 650.0, 0)

    return {
        "capex_grid_eur": round(capex_grid_eur, 0),
        "capex_cable_eur": round(cable_capex, 0),
        "capex_trafo_eur": round(trafo_capex, 0),
        "capex_flex_eur": round(flex_capex, 0),
        "capex_battery_eur": round(battery_capex, 0),
        "copper_baseline_eur": round(copper_baseline_eur, 0),
        "savings_vs_copper_eur": round(savings_vs_copper_eur, 0),
        "opex_eur_yr": opex_eur_yr,
        "excavation_meters": round(excavation_m, 1),
        "total_street_meters": round(total_length_m, 1),
    }


def _compute_gamification(
    state: Dict[str, Any],
    timeseries: List[Dict[str, Any]],
    economics: Dict[str, Any],
) -> Dict[str, Any]:
    max_line = max(pt["max_line_load_pct"] for pt in timeseries)
    max_trafo = max(pt["trafo"]["load_pct"] for pt in timeseries)
    max_du = max(pt["max_abs_delta_u_pct"] for pt in timeseries)

    hp_count = sum(1 for h in state["houses"] if h["heat_pump_kw"] > 0)
    ev_count = sum(1 for h in state["houses"] if h["vehicle_type"] == "ev")
    pv_total = sum(h["pv_kwp"] for h in state["houses"])
    upgraded_count = sum(1 for ln in state["lines"] if ln["cable_type"] == "NAYY_4x240")
    flex_count = sum(1 for h in state["houses"] if h["hp_flex_14a"] or h["smart_charging"])

    grid_stable = max_line < 95.0 and max_trafo < 95.0 and max_du < 6.0

    # Score (0..100): rewards stability, smart flexibility & saving excavation vs. copper
    score = 100
    if max_line >= 100:
        score -= 30
    elif max_line >= 80:
        score -= 10
    if max_trafo >= 100:
        score -= 20
    elif max_trafo >= 80:
        score -= 8
    if max_du >= 10:
        score -= 25
    elif max_du >= 6:
        score -= 12

    score += min(15, flex_count * 3)
    if state["trafo"]["ront_enabled"]:
        score += 6
    if economics["savings_vs_copper_eur"] > 10000:
        score += 6
    score = max(0, min(100, int(score)))

    missions = [
        {
            "id": "winter_flex",
            "title_de": "Mission 1: Winter-Flex statt Baggern",
            "title_en": "Mission 1: Winter Flex over Digging",
            "desc_de": "≥4 Wärmepumpen & ≥3 E-Autos stabil (<95% Last, ΔU <6%) mit max. 2 verstärkten Kabeln.",
            "desc_en": "≥4 heat pumps & ≥3 EVs stable (<95% load, ΔU <6%) with max 2 upgraded cables.",
            "completed": hp_count >= 4 and ev_count >= 3 and grid_stable and upgraded_count <= 2,
            "progress": f"WP:{hp_count}/4 · EV:{ev_count}/3 · Max:{max_line:.0f}% · ΔU:{max_du:.1f}%",
        },
        {
            "id": "summer_pv",
            "title_de": "Mission 2: PV-Überschuss bändigen",
            "title_en": "Mission 2: Tame Solar Peak",
            "desc_de": "Sommer-Sonntag mit ≥60 kWp PV ohne Überspannung (ΔU <6%) im gesamten Straßenzug.",
            "desc_en": "Summer Sunday with ≥60 kWp PV without overvoltage (ΔU <6%) across the feeder.",
            "completed": state["day_type"] == "summer_sunday" and pv_total >= 60 and max_du < 6.0,
            "progress": f"PV:{pv_total}/60 kWp · ΔU:{max_du:.1f}%",
        },
        {
            "id": "rural_emob",
            "title_de": "Mission 3: Ländliche E-Mobilität",
            "title_en": "Mission 3: Rural E-Mobility",
            "desc_de": "Ländliches Netz mit ≥4 E-Autos & öffentl. Ladesäule (≥1 EV) spannungsstabil halten.",
            "desc_en": "Keep rural grid stable with ≥4 EVs & public charger (≥1 EV).",
            "completed": (
                state["density"] == "rural"
                and ev_count >= 4
                and state["public_charger"]["active_evs"] >= 1
                and grid_stable
            ),
            "progress": f"EV:{ev_count}/4 · Pub:{state['public_charger']['active_evs']} · ΔU:{max_du:.1f}%",
        },
    ]

    badges = []
    if flex_count >= 2:
        badges.append({"id": "flex_pro", "de": "§14a-Flex-Profi", "en": "§14a Flex Pro"})
    if state["trafo"]["ront_enabled"]:
        badges.append({"id": "ront_master", "de": "rONT-Steuerer", "en": "rONT Operator"})
    if upgraded_count < 3 and grid_stable:
        badges.append({"id": "smart_planner", "de": "Kupfer-Sparer", "en": "Copper Saver"})

    return {
        "score": score,
        "missions": missions,
        "badges": badges,
        "kpis": {
            "max_line_load_pct": round(max_line, 1),
            "max_trafo_load_pct": round(max_trafo, 1),
            "max_abs_delta_u_pct": round(max_du, 2),
            "grid_stable": grid_stable,
            "hp_count": hp_count,
            "ev_count": ev_count,
            "pv_total_kwp": pv_total,
        },
    }


def simulate_grid(state: Dict[str, Any]) -> Dict[str, Any]:
    """Run full 24h simulation, weekly balance, economics and gamification metrics."""
    timeseries, totals = _simulate_24h_internal(state)
    hour = max(0, min(23, int(state["hour"])))
    snapshot = timeseries[hour]

    # Weekly balance extrapolated realistically (5 workdays + 2 weekend days)
    workday_factor = 7.0
    w_load = totals["e_load_kwh"] * workday_factor
    w_pv = totals["e_pv_kwh"] * workday_factor
    w_self = totals["e_self_kwh"] * workday_factor
    w_export = totals["e_export_kwh"] * workday_factor
    co2_saved_kg = w_self * 0.38  # German grid mix approx. 380 g CO2/kWh

    weekly_balance = {
        "consumption_kwh": round(w_load, 0),
        "pv_generation_kwh": round(w_pv, 0),
        "self_consumption_kwh": round(w_self, 0),
        "grid_export_kwh": round(w_export, 0),
        "ev_energy_kwh": round(totals["e_ev_kwh"] * workday_factor, 0),
        "hp_energy_kwh": round(totals["e_hp_kwh"] * workday_factor, 0),
        "peak_load_kw": round(totals["peak_load_kw"], 1),
        "peak_export_kw": round(totals["peak_export_kw"], 1),
        "autarky_pct": round((w_self / w_load) * 100.0, 1) if w_load > 0 else 0.0,
        "co2_saved_kg": round(co2_saved_kg, 0),
    }

    economics = _compute_economics(state)
    gamification = _compute_gamification(state, timeseries, economics)

    compact_series = [
        {
            "hour": pt["hour"],
            "u_k1": pt["nodes"]["K1"]["voltage_v"],
            "u_k2": pt["nodes"]["K2"]["voltage_v"],
            "u_k3": pt["nodes"]["K3"]["voltage_v"],
            "u_k4": pt["nodes"]["K4"]["voltage_v"],
            "du_k3_pct": pt["nodes"]["K3"]["delta_u_pct"],
            "du_k4_pct": pt["nodes"]["K4"]["delta_u_pct"],
            "trafo_load_pct": pt["trafo"]["load_pct"],
            "line1_load_pct": pt["lines"]["line_1"]["load_pct"],
            "line2_load_pct": pt["lines"]["line_2"]["load_pct"],
            "line3_load_pct": pt["lines"]["line_3"]["load_pct"],
            "max_line_load_pct": pt["max_line_load_pct"],
            "total_load_kw": pt["total_load_kw"],
            "total_pv_kw": pt["total_pv_kw"],
        }
        for pt in timeseries
    ]

    houses_ts: Dict[str, List[Dict[str, Any]]] = {h["id"]: [] for h in state["houses"]}
    for pt in timeseries:
        hr = pt["hour"]
        for hid, hdata in pt["houses"].items():
            houses_ts[hid].append({"hour": hr, **hdata})

    return {
        "hour": hour,
        "day_type": state["day_type"],
        "climate_region": state.get("climate_region", "rheinland"),
        "density": state["density"],
        "snapshot": snapshot,
        "timeseries_24h": compact_series,
        "houses_timeseries_24h": houses_ts,
        "weekly_balance": weekly_balance,
        "economics": economics,
        "gamification": gamification,
    }


def extract_node_timeseries(sim: Dict[str, Any], node_id: str) -> List[Dict[str, Any]]:
    """Return 24h voltage/load series for a specific node K1..K4."""
    key_map = {"K1": "u_k1", "K2": "u_k2", "K3": "u_k3", "K4": "u_k4"}
    if node_id not in key_map:
        raise ValueError(f"Unknown node_id: {node_id}")
    ukey = key_map[node_id]
    lkey = {
        "K1": "trafo_load_pct",
        "K2": "line1_load_pct",
        "K3": "line2_load_pct",
        "K4": "line3_load_pct",
    }[node_id]
    return [
        {
            "hour": pt["hour"],
            "voltage_v": pt[ukey],
            "delta_u_pct": round(((pt[ukey] - UN_LINE_V) / UN_LINE_V) * 100.0, 2),
            "load_pct": pt[lkey],
        }
        for pt in sim["timeseries_24h"]
    ]
