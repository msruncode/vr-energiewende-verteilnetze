using UnityEngine;
using EnergyGridVR.Network;

namespace EnergyGridVR.Privacy
{
    /// <summary>
    /// Enforces GDPR privacy-by-design requirements:
    /// - Explicit user consent before enabling local hand/room tracking
    /// - Effective Pause Mode that disables sensor/avatar forwarding immediately
    /// </summary>
    public class PrivacyPauseController : MonoBehaviour
    {
        [SerializeField] private GridWebSocketClient networkClient;
        [SerializeField] private Behaviour[] optionalSensorBehaviours; // HandTracking, Passthrough, Mic

        public bool HandTrackingConsented { get; private set; }
        public bool RoomDataConsented { get; private set; }
        public bool IsPaused { get; private set; }

        public void ApplyConsent(bool allowHandTracking, bool allowRoomData)
        {
            HandTrackingConsented = allowHandTracking;
            RoomDataConsented = allowRoomData;
            UpdateSensorState();
        }

        public async void SetPaused(bool paused)
        {
            IsPaused = paused;
            UpdateSensorState();

            if (networkClient != null)
            {
                await networkClient.SendPrivacyPauseAsync(paused);
            }
        }

        private void UpdateSensorState()
        {
            bool active = !IsPaused && (HandTrackingConsented || RoomDataConsented);
            if (optionalSensorBehaviours == null) return;
            foreach (var b in optionalSensorBehaviours)
            {
                if (b != null) b.enabled = active;
            }
        }
    }
}
