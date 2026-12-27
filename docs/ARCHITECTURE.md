# Systemarchitektur – VR-Plattform „Energiewende in elektrischen Verteilnetzen“

Dieses Dokument beschreibt die Architektur der lauffähigen WebXR- & Desktop-Referenzimplementierung sowie die direkte Überführung auf **Unity 6 (OpenXR für Meta Quest 3 + Unity WebGL für Desktop)**.

## 1. Gesamtsystem-Architektur

```mermaid
flowchart LR
    subgraph Clients["Endgeräte (25+ gleichzeitig im WLAN)"]
        Q3["Meta Quest 3\n(WebXR / optional Unity OpenXR)"]
        DT["Desktop-Browser\n(Three.js / optional Unity WebGL)"]
        DOZ["Dozierenden-Ansicht\n(Read-Only Observation)"]
    end

    subgraph Server["Simulations-Host / Server (lokales WLAN oder Cloud)"]
        HTTP["HTTP/HTTPS & Static Host\n(:8080 HTTP / :8443 HTTPS+WSS)"]
        WS["WebSocket Gateway (/ws)\nJSON 5-Stufen-Protokoll"]
        SM["SessionManager\nMandantenfähigkeit & Anti-Stale"]
        GM["GridModel\n400V-Lastfluss, Zeitreihen,\nWirtschaftlichkeit, Gamification"]
        EXP["Exporters\nPDF (fpdf2) & XLSX (openpyxl)"]
    end

    Q3 <-->|"WSS / JSON (State-Patch)"| WS
    DT <-->|"WS/WSS / JSON"| WS
    DOZ <-->|"WS/WSS (read_only)"| WS
    Q3 -->|"HTTPS GET"| EXP
    DT -->|"HTTP/HTTPS GET"| EXP
    HTTP --> WS
    WS <--> SM
    SM <--> GM
    SM --> EXP
```

## 2. Mandantenfähigkeit & 25+ gleichzeitige Endgeräte

- Jede Lerngruppe oder Einzelperson erhält eine strikt isolierte `session_id` (z. B. `DEMO-01`, `GRUPPE-A` oder automatisch generiert).
- **Singleplayer:** Jede Person arbeitet in ihrer eigenen isolierten `session_id` – Änderungen beeinflussen keine anderen Endgeräte.
- **Multiplayer:** Mehrere Endgeräte treten derselben `session_id` bei. State-Patches und Avatar-Posen werden ausschließlich innerhalb dieser Session synchronisiert.
- **Anti-Stale-Schutz:** Jede Session führt einen streng monoton steigenden `revision`-Zähler (`int`). Clients verwerfen Antworten, deren `revision` älter als der lokal bereits verarbeitete Stand ist, und senden bei Bedarf ihre `base_revision` mit.
- **Dozierenden-Modus:** Über `list_sessions` und `switch_session` (`role: "lecturer"`) können Lehrende jederzeit zwischen laufenden Sitzungen wechseln, Ergebnisse prüfen und Feedback geben, **ohne** eine zentrale dauerhafte Ergebnisdatenbank aufzubauen.

## 3. DSGVO-Datenfluss (Privacy by Design)

| Datenart | Verarbeitung | Speicherdauer | Löschung |
| :--- | :--- | :--- | :--- |
| Nutzerkennung (`user_id`) | Zufällig per `secrets.token_hex(3)` (z. B. `U-7C2A1F`), **ohne Zeitstempel** | Nur Sitzung (RAM) | Automatisch bei Disconnect |
| Avatar-Position / Blickrichtung | Nur Multiplayer-Raum, reiner In-Memory-Dict | Nur während Verbindung | Sofort bei Disconnect / Pause |
| Raumscans / Hand-Tracking / Kamera | Im Browser lokal (WebXR) bzw. lokal auf Quest 3 | Keine Übertragung ans Backend | Unmittelbar verworfen |
| Pausenmodus (`privacy_pause`) | Entfernt Avatar-Pose sofort & stoppt Sensor-/Tracking-Versand | Bis zur expliziten Fortsetzung | Sofort wirksam |
| Protokolldaten | Keine Bewegungs- oder Nutzerdaten in Logs | Flüchtig (stdout) | Keine persistente Speicherung |

## 4. Mapping WebXR-Referenz → Unity 6

| Komponente | WebXR-Referenz (sofort lauffähig) | Unity 6 Ziel-Architektur |
| :--- | :--- | :--- |
| 3D-Rendering VR | Three.js + WebXR (`immersive-vr`) auf Meta Quest 3 | Unity 6 URP + OpenXR (Meta Quest 3 APK, Stand-alone) |
| 3D-Rendering Desktop | Three.js im Browser (ohne Installation) | Unity 6 WebGL Build im Browser (ohne Installation) |
| Backend-Protokoll | `backend/server.py` (WebSocket JSON, 5 Stufen) | **Identisch** |
| C#-Anbindung | `unity-bridge/Scripts/` (fertige Referenzklassen) | Direkt ins Unity-Projekt importierbar |
| 3D-UI / VR-Panel | `vrWorldPanel.js` (CanvasTexture + Laser-Raycast) | Unity World-Space Canvas + XR Ray Interactor |
| Export PDF / XLSX | `backend/exporters.py` (`fpdf2` & `openpyxl`) | **Identisch** via HTTP/HTTPS-Download-Endpunkt |
| Lizenz | MIT | MIT |

## 5. Performance-Budget Meta Quest 3

- Zielbildrate: 72–90 FPS (Quest 3 Stand-alone)
- Geometriestrategie: Low-Poly-Gebäude, geteilte Standard-Materialien, prozedural generierte Canvas-Texturen für Messknoten & VR-Panel (keine schweren externen Textur-Downloads)
- Schatten: Optimiertes Directional Light mit sauberem Frustum, reduzierte Draw Calls
- Netzwerk: Kompakte JSON-State-Patches statt Vollszenario-Übertragung; gedrosselte Avatar-Updates
