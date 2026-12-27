# WebSocket- & REST-Schnittstellenspezifikation (JSON)

Dokumentation des 5-stufigen Echtzeit-Kommunikationsprotokolls zwischen Meta Quest 3 / Desktop-Clients und dem Python-Berechnungsbackend.

- **WebSocket Endpoint:** `ws://<host>:8080/ws` bzw. `wss://<host>:8443/ws`
- **Format:** UTF-8 JSON mit Typfeld `type` und optionaler `request_id` (für Korrelation asynchroner Antworten).

---

## 1. Client → Server Nachrichten

### Schritt 1: Initialisierung & Szenarienauswahl (`init_scenario`)
```json
{
  "type": "init_scenario",
  "request_id": "req-1",
  "session_id": "DEMO-01",
  "mode": "single",
  "role": "student",
  "density": "urban",
  "day_type": "winter_workday",
  "hour": 18,
  "lang": "de"
}
```
- `mode`: `"single"` | `"multi"`
- `role`: `"student"` | `"lecturer"`
- `density`: `"urban"` | `"rural"`
- `day_type`: `"winter_workday"` | `"summer_sunday"` | `"transition_workday"`

### Schritt 2: Ereignisbasierte Systemänderung (`state_patch`)
Überträgt ausschließlich die geänderten Parameter (kein Komplettzustand).
```json
{
  "type": "state_patch",
  "request_id": "req-2",
  "session_id": "DEMO-01",
  "base_revision": 1,
  "patch": {
    "target_type": "line",
    "target_id": "line_1",
    "changes": { "cable_type": "NAYY_4x240" }
  }
}
```
Unterstützte `target_type`-Werte:
- `"grid"`: `density`, `day_type`, `hour`
- `"trafo"` (`trafo_1`): `rated_kva` (`400|630`), `ront_enabled` (`bool`), `tap_percent` (`-2.0..+2.0`)
- `"line"` (`line_1|line_2|line_3`): `cable_type` (`"NAYY_4x150" | "NAYY_4x240"`)
- `"house"` (`house_1..house_6`): `renovated`, `heat_pump_kw` (`0|6|12`), `hp_flex_14a`, `pv_kwp` (`0|10|20`), `battery_kwh` (`0|10|20`), `vehicle_type` (`"ice"|"ev"`), `wallbox_kw` (`0|11|22`), `smart_charging`
- `"charger"` (`charger_pub_1`): `active_evs` (`0..2`), `port_kw` (`11|22`), `load_management` (`bool`)

### Schritt 3: Zeit- und Zeitraffersimulation (`time_control` & `get_timeseries`)
```json
{ "type": "time_control", "request_id": "req-3", "day_type": "summer_sunday", "hour": 13 }
```
```json
{ "type": "get_timeseries", "request_id": "req-4", "node_id": "K3" }
```

### Schritt 5: Sitzungstrennung, Multiplayer & DSGVO
```json
{ "type": "avatar_pose", "pos": [0.0, 1.6, 5.0], "rot_y": 0.4, "view": "street" }
{ "type": "privacy_pause", "paused": true }
{ "type": "list_sessions" }
{ "type": "switch_session", "session_id": "GRUPPE-A", "mode": "multi", "role": "lecturer" }
{ "type": "reset_scenario" }
```

---

## 2. Server → Client Nachrichten (Schritt 4: ID-Zuordnung)

### `state_snapshot` (Antwort auf `init_scenario`, `state_patch`, `time_control`, `reset_scenario`)
```json
{
  "type": "state_snapshot",
  "request_id": "req-2",
  "session_id": "DEMO-01",
  "user_id": "U-7C2A1F",
  "revision": 2,
  "reason": "state_patch",
  "last_change": {
    "user_id": "U-7C2A1F",
    "summary_de": "LINE_1: NAYY 4x240 mm²",
    "summary_en": "LINE_1: NAYY 4x240 mm²"
  },
  "state": { "...": "Topologie, Gebäude, Leitungen, Trafo, Ladesäule" },
  "simulation": {
    "hour": 18,
    "day_type": "winter_workday",
    "snapshot": { "nodes": {}, "lines": {}, "trafo": {}, "alerts": [] },
    "timeseries_24h": [],
    "weekly_balance": {},
    "economics": {},
    "gamification": { "score": 82, "missions": [] }
  },
  "participants": [{ "user_id": "U-7C2A1F", "role": "student", "paused": false }]
}
```

### Weitere Server-Events
- `timeseries_data`: Gezielte 24h-Zeitreihe eines Knotens (`node_id`)
- `avatars_update`: Flüchtige Multiplayer-Positionen der aktuellen Session (nur im RAM)
- `sessions_list`: Aktive Sitzungen für den Dozierenden-Modus (ohne Persistenz)
- `error`: Strukturierte Fehlermeldung (`code`, `message_de`, `message_en`, `request_id`) – letzter gültiger Client-Zustand bleibt erhalten!

---

## 3. REST-Endpunkte

| Methode & Pfad | Beschreibung |
| :--- | :--- |
| `GET /api/health` | Status, aktive Sessions, verbundene Clients |
| `GET /api/sessions` | Übersicht aktiver Sitzungen (Dozierenden-Modus) |
| `GET /api/export/pdf?session_id=DEMO-01&lang=de` | Download PDF-Report mit KPI-Tabelle & 24h-Vektordiagramm |
| `GET /api/export/xlsx?session_id=DEMO-01&lang=de` | Download Excel-Arbeitsmappe (5 Tabellenblätter) |
