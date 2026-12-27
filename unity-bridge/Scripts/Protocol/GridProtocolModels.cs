using System;
using System.Collections.Generic;

namespace EnergyGridVR.Protocol
{
    /// <summary>
    /// Shared JSON protocol models matching docs/PROTOCOL_SPEC.md and backend/server.py.
    /// Compatible with both Meta Quest 3 (OpenXR) and Unity WebGL builds.
    /// </summary>
    [Serializable]
    public class InitScenarioMessage
    {
        public string type = "init_scenario";
        public string request_id;
        public string session_id = "DEMO-01";
        public string mode = "multi"; // "single" | "multi"
        public string role = "student"; // "student" | "lecturer"
        public string density = "urban"; // "urban" | "rural"
        public string day_type = "winter_workday";
        public int hour = 18;
        public string lang = "de";
    }

    [Serializable]
    public class StatePatchPayload
    {
        public string target_type; // "grid" | "trafo" | "line" | "house" | "charger"
        public string target_id;
        public Dictionary<string, object> changes = new Dictionary<string, object>();
    }

    [Serializable]
    public class StatePatchMessage
    {
        public string type = "state_patch";
        public string request_id;
        public string session_id;
        public int base_revision;
        public StatePatchPayload patch;
    }

    [Serializable]
    public class TimeControlMessage
    {
        public string type = "time_control";
        public string request_id;
        public string day_type;
        public int hour;
    }

    [Serializable]
    public class PrivacyPauseMessage
    {
        public string type = "privacy_pause";
        public string request_id;
        public bool paused;
    }

    [Serializable]
    public class NodeSnapshotDto
    {
        public string id;
        public float voltage_v;
        public float delta_u_pct;
        public float current_a;
        public float power_kw;
        public float load_pct;
        public string status; // "ok" | "warning" | "critical"
    }

    [Serializable]
    public class LineSnapshotDto
    {
        public string id;
        public string cable_type;
        public float load_pct;
        public float current_a;
        public string flow_direction; // "forward" | "reverse"
        public string status;
    }
}
