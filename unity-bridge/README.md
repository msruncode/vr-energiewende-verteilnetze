# Unity 6 Architektur-Bridge (Meta Quest 3 OpenXR + Unity WebGL)

Dieser Ordner enthält sauber strukturierte C#-Referenzmodule, mit denen die Verteilnetz-Simulation **1:1 in Unity 6** (native Stand-alone-APK für **Meta Quest 3** via OpenXR sowie browserbasierter **Unity WebGL** Build) übernommen werden kann – gegen dasselbe Python-WebSocket-Backend (`../backend/server.py`) wie der WebXR-Prototyp.

## Empfohlene Unity-6-Projektstruktur

```text
Assets/
└── EnergyGridVR/
    ├── Scripts/
    │   ├── Protocol/GridProtocolModels.cs      # JSON-Datenverträge (5-Stufen-Protokoll)
    │   ├── Network/GridWebSocketClient.cs      # Async Client + Anti-Stale-Revision-Guard
    │   ├── Grid/GridStatePatchApplier.cs       # Event-basierte 3D-Aktualisierung & Bodenradar
    │   └── Privacy/PrivacyPauseController.cs   # DSGVO-Einwilligung & wirksamer Pausenmodus
    ├── Prefabs/                                # Wohngebäude, Trafo, KVS, WP, PV, EV, Messsäule
    └── Scenes/
        ├── Street_Urban_Rural.unity            # Gemeinsame Hauptszene (Quest 3 + WebGL)
        └── Demo_Showcase.unity                 # Eigenständige Demo-Szene (MIT-Lizenz)
```

## Plattform-Mapping

| Komponente | Meta Quest 3 (Android/OpenXR) | Desktop (Unity WebGL) |
| :--- | :--- | :--- |
| WebSocket-Transport | `System.Net.WebSockets.ClientWebSocket` | Browser-JS-Interop (`jslib`) |
| Render-Pipeline | URP Mobile (72–90 FPS, Baked GI) | URP Balanced (ohne Installation) |
| Interaktion | XR Interaction Toolkit (Ray + Teleport) | Mouse Raycast + Orbit/WASD |
| PDF-/XLSX-Export | `Application.OpenURL(...)` | Browser-Download via `/api/export/*` |

## Einbinden in Unity 6

1. Neues **Unity 6 URP Projekt** erstellen (`OpenXR` für Android/Quest 3, `WebGL` Build Support).
2. Den Ordner `unity-bridge/Scripts/` nach `Assets/EnergyGridVR/Scripts/` kopieren.
3. Optionales Paket `com.unity.nuget.newtonsoft-json` über den Package Manager hinzufügen.
4. `GridWebSocketClient` an ein `NetworkManager`-GameObject hängen und `serverUrl` auf `wss://<SERVER-IP>:8443/ws` setzen.
