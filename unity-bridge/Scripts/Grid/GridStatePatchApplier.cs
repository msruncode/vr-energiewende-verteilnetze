using UnityEngine;

namespace EnergyGridVR.Grid
{
    /// <summary>
    /// Applies backend grid states to Unity 3D scene elements (Ground Radar transparency,
    /// cable load color/thickness, PV/HeatPump/EV visibility and walk-in perspective rigs).
    /// </summary>
    public class GridStatePatchApplier : MonoBehaviour
    {
        [Header("Ground Radar Materials (Road / Sidewalk / Ground)")]
        [SerializeField] private Material[] surfaceMaterials;
        [Range(0.15f, 0.45f)] [SerializeField] private float radarAlpha = 0.25f;

        [Header("Perspective Anchors")]
        [SerializeField] private Transform xrOriginRig;
        [SerializeField] private Transform overviewAnchor;
        [SerializeField] private Transform streetAnchor;
        [SerializeField] private Transform substationInteriorAnchor;
        [SerializeField] private Transform house1InteriorAnchor;

        public bool RadarEnabled { get; private set; }

        public void SetGroundRadarMode(bool enabled)
        {
            RadarEnabled = enabled;
            if (surfaceMaterials == null) return;

            foreach (var mat in surfaceMaterials)
            {
                if (mat == null || !mat.HasProperty("_BaseColor")) continue;
                Color c = mat.GetColor("_BaseColor");
                c.a = enabled ? radarAlpha : 1.0f;
                mat.SetColor("_BaseColor", c);
                mat.SetFloat("_Surface", enabled ? 1f : 0f); // URP Transparent vs Opaque
            }
        }

        public void SwitchPerspective(string viewKey)
        {
            if (xrOriginRig == null) return;
            Transform target = viewKey switch
            {
                "overview" => overviewAnchor,
                "trafo" => substationInteriorAnchor,
                "house1" => house1InteriorAnchor,
                _ => streetAnchor
            };
            if (target != null)
            {
                xrOriginRig.SetPositionAndRotation(target.position, target.rotation);
            }
        }

        public static Color StatusToColor(string status) => status switch
        {
            "critical" => new Color(0.94f, 0.27f, 0.27f),
            "warning" => new Color(0.96f, 0.62f, 0.04f),
            _ => new Color(0.13f, 0.77f, 0.37f)
        };
    }
}
