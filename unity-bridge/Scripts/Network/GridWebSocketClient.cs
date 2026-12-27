using System;
using System.Collections.Concurrent;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;
using EnergyGridVR.Protocol;

namespace EnergyGridVR.Network
{
    /// <summary>
    /// Asynchronous WebSocket client with monotonic revision protection (Anti-Stale)
    /// and graceful offline retention of the last valid grid state.
    /// </summary>
    public class GridWebSocketClient : MonoBehaviour
    {
        [Header("Backend Endpoint (LAN / Localhost)")]
        [SerializeField] private string serverUrl = "wss://192.168.1.100:8443/ws";
        [SerializeField] private string sessionId = "DEMO-01";
        [SerializeField] private string mode = "multi";

        public event Action<string, int> OnSnapshotJsonReceived;
        public event Action<string> OnConnectionError;

        public int CurrentRevision { get; private set; } = 0;
        public bool IsConnected => _ws != null && _ws.State == WebSocketState.Open;

        private ClientWebSocket _ws;
        private CancellationTokenSource _cts;
        private int _reqCounter = 0;
        private readonly ConcurrentQueue<string> _mainThreadQueue = new ConcurrentQueue<string>();

        public async void ConnectToBackend()
        {
            _cts = new CancellationTokenSource();
            _ws = new ClientWebSocket();

            try
            {
                await _ws.ConnectAsync(new Uri(serverUrl), _cts.Token);
                var initMsg = new InitScenarioMessage
                {
                    request_id = NextRequestId(),
                    session_id = sessionId,
                    mode = mode
                };
                await SendRawJsonAsync(JsonUtility.ToJson(initMsg));
                _ = ReceiveLoopAsync(_cts.Token);
            }
            catch (Exception ex)
            {
                OnConnectionError?.Invoke($"Verbindung fehlgeschlagen: {ex.Message}");
            }
        }

        private async Task ReceiveLoopAsync(CancellationToken token)
        {
            var buffer = new byte[16384];
            var sb = new StringBuilder();

            while (_ws.State == WebSocketState.Open && !token.IsCancellationRequested)
            {
                sb.Clear();
                WebSocketReceiveResult result;
                do
                {
                    result = await _ws.ReceiveAsync(new ArraySegment<byte>(buffer), token);
                    if (result.MessageType == WebSocketMessageType.Close)
                    {
                        OnConnectionError?.Invoke("WebSocket-Verbindung wurde beendet. Letzter Zustand bleibt erhalten.");
                        return;
                    }
                    sb.Append(Encoding.UTF8.GetString(buffer, 0, result.Count));
                }
                while (!result.EndOfMessage);

                _mainThreadQueue.Enqueue(sb.ToString());
            }
        }

        private void Update()
        {
            while (_mainThreadQueue.TryDequeue(out string json))
            {
                // Parse revision guard before forwarding to scene applier (Newtonsoft/JsonUtility)
                int incomingRev = ExtractRevisionHint(json);
                if (incomingRev > 0 && incomingRev < CurrentRevision)
                {
                    // Discard stale response so UI state never rolls back silently
                    continue;
                }
                if (incomingRev > CurrentRevision)
                {
                    CurrentRevision = incomingRev;
                }
                OnSnapshotJsonReceived?.Invoke(json, CurrentRevision);
            }
        }

        public async Task SendRawJsonAsync(string json)
        {
            if (!IsConnected)
            {
                OnConnectionError?.Invoke("Offline: Änderung nicht gesendet. Letzter gültiger Zustand bleibt aktiv.");
                return;
            }
            byte[] data = Encoding.UTF8.GetBytes(json);
            await _ws.SendAsync(new ArraySegment<byte>(data), WebSocketMessageType.Text, true, _cts.Token);
        }

        public Task SendPrivacyPauseAsync(bool paused)
        {
            var msg = new PrivacyPauseMessage { request_id = NextRequestId(), paused = paused };
            return SendRawJsonAsync(JsonUtility.ToJson(msg));
        }

        public void OpenExportReport(string format, string lang = "de")
        {
            // Uses same server host for both Quest 3 and WebGL export download
            string baseHttp = serverUrl.Replace("wss://", "https://").Replace("ws://", "http://").Replace("/ws", "");
            Application.OpenURL($"{baseHttp}/api/export/{format}?session_id={sessionId}&lang={lang}");
        }

        private string NextRequestId() => $"unity-{++_reqCounter}";

        private int ExtractRevisionHint(string json)
        {
            int idx = json.IndexOf("\"revision\":", StringComparison.Ordinal);
            if (idx < 0) return -1;
            int start = idx + 11;
            int end = json.IndexOfAny(new[] { ',', '}' }, start);
            if (end < 0) return -1;
            return int.TryParse(json.Substring(start, end - start).Trim(), out int rev) ? rev : -1;
        }

        private void OnDestroy()
        {
            _cts?.Cancel();
            _ws?.Dispose();
        }
    }
}
