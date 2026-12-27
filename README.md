# VR-Energiewende Verteilnetze

> **Interaktive 3D- & WebXR-Lern- und Simulationsumgebung für elektrische 400V-Verteilnetze**  
> Lauffähig auf **Meta Quest 3 (WebXR über HTTPS/WLAN)** und im **Desktop-Browser** – inklusive echtem **Python-Lastflussbackend (WebSocket/JSON)**, **PDF-/XLSX-Export**, **25+ parallelen Sessions**, **Multiplayer**, **DSGVO Privacy-by-Design** und **Unity-6-C#-Architektur-Bridge**.

[![CI](https://github.com/msruncode/vr-energiewende-verteilnetze/actions/workflows/ci.yml/badge.svg)](https://github.com/msruncode/vr-energiewende-verteilnetze/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0ea5e9.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Backend-Python_3.10+_%7C_aiohttp-10b981.svg)](backend/)
[![WebXR](https://img.shields.io/badge/VR-Meta_Quest_3_(WebXR)-f59e0b.svg)](prototype-webxr/)
[![Unity Bridge](https://img.shields.io/badge/Unity-6_C%23_Bridge-6366f1.svg)](unity-bridge/)

---

## Visual Showcase

![Cyberpunk-2077-Dusk-Ansicht mit Neon-Skyline, Fernsehturm, volumetrischen Laternenkegeln und CSS2D-Messschildern](docs/media/showcase_cyber_dusk.png)

| Architektur-Straßenzug (1:1-Perspektive, Sommer) | Bodenradar / X-Ray-Modus (Winter 18:00, `L1` Überlast 111 %) |
| :---: | :---: |
| ![Straßenansicht mit 6 detaillierten deutschen Gebäudetypen](docs/media/showcase_street_architecture.png) | ![Bodenradar mit transparentem Straßenaufbau und roter Warnung auf L1](docs/media/showcase_ground_radar.png) |

| Überblick aller 6 Gebäude, 110-kV-Masten, Windräder & SVG-Charts | Begehbares Eco-Musterhaus (`H1`: Speicher, HAK & Pufferspeicher) |
| :---: | :---: |
| ![Überblick aller 6 architektonischen Gebäudetypen im Verteilnetz](docs/media/showcase_neighborhood.png) | ![Innenansicht des begehbaren Eco-Musterhauses mit Speicher und HAK](docs/media/showcase_walkin_eco_house.png) |

*Pure-Math `THREE.DataTexture`-PBR-Engine (`map` + echte Tangentenraum-`normalMap` + `roughnessMap`), 100 % unabhängig von `HTMLCanvasElement` (Firefox-sicher!), `CSS2D`-Smart-Grid-Displays mit Inline-SVG-Tachos, 360°-Cyberpunk-2077-Skyline (`InstancedMesh`), animierte Tiere (Vögel, Katze, Hund, Schmetterlinge), analoge Street-Props und Meta-Quest-3-WebXR-Optimierung (`setFoveation(0.5)`, `setFramebufferScaleFactor(1.25)`).*

---

## Feature-Highlights

| Bereich | Funktionsumfang |
| :--- | :--- |
| **3D-Straßenzug & Begehung** | 6 detaillierte deutsche Gebäudetypen (`H1` begehbar mit Eichenparkett, Heimspeicher, Smart-Meter-HAK & Pufferspeicher), begehbare Trafostation (`rONT`), KVS, öffentl. Ladesäule (`2×22 kW`), PV auf Aluschienen, WP, Bistro-Tische, Clearcoat-E-Autos/Verbrenner |
| **Bodenradar / X-Ray-Modus** | Schaltbare transparente Straßenoberfläche mit Stromkabeln (`NAYY 4x150` / `4x240`), animiertem Energiefluss (inkl. PV-Rückspeisung), Hausanschlüssen, Fernwärme & Gasleitung |
| **Realistische 400V-Simulation** | Radiale 3-Phasen-Lastflussberechnung, urbane & ländliche Leitungslängen, **3 Klimaregionen** (`Rheinland`, `Mittelgebirge`, `Süddeutschland`), 3 Tagestypen, Batteriespeicher-SOC, § 14a EnWG Flexibilisierung & rONT-Regelung |
| **Virtuelle Messknoten (`K1–K4`)** | Hochauflösende `512×352`-Smart-Grid-Stelen mit nachlaufendem Analogzeiger, Spannung/ΔU, Strom, Leistung, Auslastung und blinkender DIN-EN-50160-Warnleuchte |
| **Meta Quest 3 & Desktop** | Schwebendes interaktives 3D-VR-Leitstand-Panel (3 Tabs), Laser-Raycast, Thumbstick-Locomotion, Snap-Turn & Teleport, **Grafik-Toggle (Ultra / Schnell)**, **Labels-Toggle** & WebAudio-Klangkulisse (50Hz-Trafobrummen) |
| **Multi-Session & Multiplayer** | Getestet mit **25+ parallelen, isolierten Sitzungen**, synchronisierten Multiplayer-Avataren, Anti-Stale-Revision-Guard und Dozierenden-Überblick (ohne zentrale Persistenz) |
| **Auswertung & Vergleich** | 24h-Zeitraffer, **Objekt-24h-Detailgraph (PV/WP/EV)** im Inspektor, **Vorher/Nachher-Szenario-Vergleich (A → B)**, Wochenbilanz, Wirtschaftlichkeit vs. Kupfer-Vollausbau, Gamification (Score + 3 Missionen), **PDF-Report** & **Excel-Export (`.xlsx`, 5 Sheets)** |
| **DSGVO, Tutorial & Sprache** | Anonyme Session-IDs ohne Zeitstempel, RAM-only Positionsdaten, Einwilligungsdialog, technisch wirksamer Pausen-/Sensor-Aus-Modus (inkl. Audio-Mute), **DE/EN**-Oberfläche & **7-Schritte-Tutorial mit geführten 3D-Kamerafahrten** |
| **Unity-6-Migration** | Sofort importierbare C#-Referenzmodule in [`unity-bridge/`](unity-bridge/) für native Meta-Quest-3-OpenXR- und Unity-WebGL-Builds gegen dasselbe Python-Backend |

---

## Schnellstart (Desktop & Meta Quest 3)

### Option 1: One-Click-Launcher (Linux/macOS)

```bash
pip install -r backend/requirements.txt
./start_prototype.sh
```

Das Skript ermittelt automatisch die LAN-IP, erzeugt bei Bedarf ein lokales selbstsigniertes TLS-Zertifikat in `certs/`, baut das WebXR-Frontend und startet das Backend dual auf **HTTP (`:8080`)** und **HTTPS + WSS (`:8443`)**.

### Option 2: Manuell starten

```bash
# 1. Python-Abhängigkeiten
pip install -r backend/requirements.txt

# 2. Frontend bauen
cd prototype-webxr
npm ci
npm run build
cd ..

# 3. Server starten (HTTP + optional HTTPS für Quest 3)
python3 backend/server.py --host 0.0.0.0 --http-port 8080
```

### Ausprobieren
- **Desktop-Browser:** `http://localhost:8080` (Chrome, Edge oder Firefox – keine Installation nötig)
- **Meta Quest 3 (selbes WLAN):** Im **Meta Quest Browser** `https://<LAN-IP>:8443` öffnen, einmalig das lokale Zertifikat bestätigen (*Erweitert → Weiter*) und auf **„VR starten (Quest 3)“** tippen.

#### Quest-3-Controller-Steuerung
- **Laser + Trigger:** Gebäude, Trafostation, Kabel **und** alle Buttons auf dem 3D-VR-Panel bedienen.
- **Linker Thumbstick:** Flüssig bewegen (1:1-Straße, Trafostation, Haus 1).
- **Rechter Thumbstick:** Snap-Turn (30° drehen).
- **Grip / Squeeze:** VR-Panel direkt vor dich holen.

---

## Repository-Struktur

```text
vr-energiewende-verteilnetze/
├── .github/workflows/ci.yml           # GitHub Actions CI (Python Tests + Vite Build)
├── docs/
│   ├── ARCHITECTURE.md                # Systemarchitektur, 25+ Sessions, DSGVO, Unity-Mapping
│   └── PROTOCOL_SPEC.md               # 5-Stufen-WebSocket-JSON-Spezifikation & REST-API
├── backend/
│   ├── requirements.txt               # Python-Abhängigkeiten
│   ├── grid_model.py                  # 400V-Verteilnetz-Lastfluss, Profile, Wirtschaftlichkeit, Missionen
│   ├── session_manager.py             # Isolierte Sessions, anonyme IDs, RAM-only Avatare
│   ├── exporters.py                   # PDF-Report (fpdf2) & XLSX (openpyxl, 5 Sheets)
│   ├── server.py                      # aiohttp HTTP/HTTPS + WSS Server
│   └── test_backend.py                # Unit- & 25-Session-Integrationstests
├── prototype-webxr/
│   ├── index.html                     # Desktop- & WebXR-Hostseite
│   ├── package.json & vite.config.js  # Three.js + Vite
│   └── src/
│       ├── main.js                    # Szenen-/State-Orchestrierung
│       ├── i18n.js                    # DE / EN Übersetzungen
│       ├── wsClient.js                # Asynchroner WS-Client mit Anti-Stale-Schutz
│       ├── style.css                  # Barrierefreies Dark-Energy-UI
│       ├── scene/
│       │   ├── gridScene.js           # Straßenzug, Gebäude, Trafo, KVS, Bodenradar, Avatare
│       │   ├── meterNodes.js          # 3D-Messsäulen K1–K4 mit Zeiger & Warnleuchte
│       │   ├── vrControls.js          # Meta Quest 3 Controller, Laser, Teleport, Snap-Turn
│       │   └── vrWorldPanel.js        # Interaktives 3D-VR-Dashboard (3 Tabs)
│       └── ui/
│           ├── desktopHud.js          # HUD, Charts, Wirtschaftlichkeit, Missionen
│           ├── inspector.js           # Kontext-Inspektor für Gebäude, Trafo, Leitungen
│           └── modals.js              # Native <dialog> Modals (DSGVO, Pause, 7-Schritt-Tutorial)
├── unity-bridge/
│   ├── README.md                      # Import- & Migrationsleitfaden für Unity 6
│   └── Scripts/                       # C# Protokoll, WebSocket, State-Patch & Privacy-Pause
├── start_prototype.sh                 # One-Click-Launcher (TLS + Build + Dual-Server)
├── LICENSE                            # MIT
└── README.md
```

---

## Tests & Qualitätssicherung

```bash
# Backend Unit- & 25-Session-Integrationstests
python3 -m unittest discover -s backend -p "test_*.py" -v

# Frontend Produktions-Build
cd prototype-webxr && npm run build
```

---

## Lizenz & Drittkomponenten

Veröffentlicht unter der **MIT-Lizenz** ([LICENSE](LICENSE)).

| Komponente | Einsatz | Lizenz |
| :--- | :--- | :--- |
| `three` | 3D-Rendering & WebXR | MIT |
| `vite` | Frontend Build-Tool | MIT |
| `aiohttp` | HTTP/HTTPS- & WebSocket-Server | Apache-2.0 |
| `numpy` | Numerik | BSD-3-Clause |
| `openpyxl` | Excel-Export (`.xlsx`) | MIT |
| `fpdf2` | PDF-Report-Erstellung | LGPL-3.0 |
