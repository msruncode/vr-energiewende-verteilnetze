#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

HTTP_PORT="${HTTP_PORT:-8080}"
HTTPS_PORT="${HTTPS_PORT:-8443}"
CERT_DIR="$ROOT_DIR/certs"
CERT_FILE="$CERT_DIR/cert.pem"
KEY_FILE="$CERT_DIR/key.pem"

# Detect primary LAN IP for Meta Quest 3 access
LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
if [[ -z "${LAN_IP:-}" ]]; then
  LAN_IP="127.0.0.1"
fi

# Generate self-signed TLS cert with SAN if missing (required for WebXR on Quest 3)
if [[ ! -f "$CERT_FILE" || ! -f "$KEY_FILE" ]]; then
  echo "[1/3] Erzeuge lokales TLS-Zertifikat für Quest 3 WebXR (SAN: ${LAN_IP}, localhost)..."
  mkdir -p "$CERT_DIR"
  openssl req -x509 -newkey rsa:2048 -nodes \
    -keyout "$KEY_FILE" \
    -out "$CERT_FILE" \
    -days 365 \
    -subj "/CN=VR-Energiewende-Local" \
    -addext "subjectAltName=IP:${LAN_IP},IP:127.0.0.1,DNS:localhost" >/dev/null 2>&1
fi

# Build WebXR frontend if dist/ does not exist
if [[ ! -f "$ROOT_DIR/prototype-webxr/dist/index.html" ]]; then
  echo "[2/3] Baue WebXR-Frontend (Three.js + Vite)..."
  (cd "$ROOT_DIR/prototype-webxr" && npm install && npm run build)
else
  echo "[2/3] Frontend-Build vorhanden (prototype-webxr/dist)."
fi

PYTHON_BIN="${PYTHON_BIN:-python3}"

echo ""
echo "=================================================================="
echo "  VR-Energiewende Verteilnetze · WebXR (Quest 3) & Desktop"
echo "=================================================================="
echo "  Desktop-Browser : http://localhost:${HTTP_PORT}"
echo "  Meta Quest 3 VR : https://${LAN_IP}:${HTTPS_PORT}"
echo "  (Im Quest Browser einmalig TLS-Warnung bestätigen -> VR starten)"
echo "=================================================================="
echo ""

exec "$PYTHON_BIN" "$ROOT_DIR/backend/server.py" \
  --host 0.0.0.0 \
  --http-port "$HTTP_PORT" \
  --https-port "$HTTPS_PORT" \
  --cert "$CERT_FILE" \
  --key "$KEY_FILE"
