"""Dual HTTP/HTTPS aiohttp server providing WebSocket API, exports and static WebXR app."""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import ssl
from pathlib import Path
from typing import Any, Dict, Optional, Set

from aiohttp import WSMsgType, web

from exporters import generate_pdf_report, generate_xlsx_report
from grid_model import extract_node_timeseries
from session_manager import SessionManager, generate_anonymous_user_id

ROOT_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT_DIR / "prototype-webxr" / "dist"


class ClientConn:
    def __init__(self, ws: web.WebSocketResponse, user_id: str) -> None:
        self.ws = ws
        self.user_id = user_id
        self.session_id: Optional[str] = None
        self.role: str = "student"


def create_app() -> web.Application:
    app = web.Application()
    sm = SessionManager()
    # Pre-seed a shared showcase room for instant multiplayer testing
    sm.join("SYSTEM-INIT", "DEMO-01", mode="multi", role="student")
    sm.leave("SYSTEM-INIT", "DEMO-01")

    clients: Dict[str, ClientConn] = {}
    session_clients: Dict[str, Set[str]] = {}

    app["session_manager"] = sm
    app["clients"] = clients
    app["session_clients"] = session_clients

    def _attach_to_session(conn: ClientConn, new_session_id: str) -> None:
        if conn.session_id and conn.session_id != new_session_id:
            old_set = session_clients.get(conn.session_id)
            if old_set:
                old_set.discard(conn.user_id)
                if not old_set:
                    session_clients.pop(conn.session_id, None)
            sm.leave(conn.user_id, conn.session_id)
        conn.session_id = new_session_id
        session_clients.setdefault(new_session_id, set()).add(conn.user_id)

    async def _send_json(ws: web.WebSocketResponse, payload: Dict[str, Any]) -> None:
        if not ws.closed:
            await ws.send_json(payload)

    async def _broadcast_session(session_id: str, reason: str, request_id: Optional[str] = None) -> None:
        sess = sm.get(session_id)
        if not sess:
            return
        for uid in list(session_clients.get(session_id, set())):
            target = clients.get(uid)
            if target and not target.ws.closed:
                payload = sess.snapshot_payload(uid, reason=reason, request_id=request_id)
                await _send_json(target.ws, payload)

    async def _broadcast_avatars(session_id: str) -> None:
        sess = sm.get(session_id)
        if not sess:
            return
        avatars = sess.avatars_payload()
        for uid in list(session_clients.get(session_id, set())):
            target = clients.get(uid)
            if target and not target.ws.closed:
                await _send_json(
                    target.ws,
                    {
                        "type": "avatars_update",
                        "session_id": session_id,
                        "avatars": avatars,
                    },
                )

    async def ws_handler(request: web.Request) -> web.WebSocketResponse:
        ws = web.WebSocketResponse(heartbeat=25.0)
        await ws.prepare(request)

        user_id = generate_anonymous_user_id()
        conn = ClientConn(ws=ws, user_id=user_id)
        clients[user_id] = conn

        try:
            async for msg in ws:
                if msg.type == WSMsgType.TEXT:
                    try:
                        data = json.loads(msg.data)
                        if not isinstance(data, dict):
                            raise ValueError("JSON root must be an object")
                    except (json.JSONDecodeError, ValueError) as exc:
                        await _send_json(
                            ws,
                            {
                                "type": "error",
                                "code": "invalid_json",
                                "message_de": f"Ungültige JSON-Nachricht: {exc}",
                                "message_en": f"Invalid JSON message: {exc}",
                            },
                        )
                        continue

                    mtype = data.get("type")
                    req_id = data.get("request_id")

                    try:
                        if mtype == "init_scenario":
                            sid = data.get("session_id") or "DEMO-01"
                            mode = data.get("mode", "single")
                            role = data.get("role", "student")
                            sess = sm.join(
                                user_id=user_id,
                                session_id=sid,
                                mode=mode,
                                role=role,
                                density=data.get("density"),
                                day_type=data.get("day_type"),
                                hour=data.get("hour"),
                            )
                            conn.role = role
                            _attach_to_session(conn, sess.session_id)
                            await _send_json(ws, sess.snapshot_payload(user_id, "init_scenario", req_id))
                            if sess.mode == "multi":
                                for uid in list(session_clients.get(sess.session_id, set())):
                                    if uid == user_id:
                                        continue
                                    target = clients.get(uid)
                                    if target and not target.ws.closed:
                                        await _send_json(
                                            target.ws,
                                            sess.snapshot_payload(uid, reason="participant_joined"),
                                        )

                        elif mtype == "state_patch":
                            if not conn.session_id:
                                raise ValueError("Session not initialized")
                            sess = sm.get(conn.session_id)
                            if not sess:
                                raise ValueError("Session missing")
                            base_rev = data.get("base_revision")
                            patch = data.get("patch")
                            if not isinstance(patch, dict):
                                raise ValueError("Missing patch object")
                            sess, _, _ = sm.apply_patch(conn.session_id, user_id, patch)
                            # Always broadcast authoritative snapshot with monotonic revision
                            await _broadcast_session(sess.session_id, "state_patch", request_id=req_id)
                            _ = base_rev  # informational; server guarantees monotonic ordering

                        elif mtype == "time_control":
                            if not conn.session_id:
                                raise ValueError("Session not initialized")
                            sess = sm.set_time(
                                conn.session_id,
                                user_id,
                                day_type=data.get("day_type"),
                                hour=data.get("hour"),
                            )
                            await _broadcast_session(sess.session_id, "time_control", request_id=req_id)

                        elif mtype == "get_timeseries":
                            if not conn.session_id:
                                raise ValueError("Session not initialized")
                            sess = sm.get(conn.session_id)
                            if not sess:
                                raise ValueError("Session missing")
                            node_id = str(data.get("node_id", "K3"))
                            series = extract_node_timeseries(sess.simulation, node_id)
                            await _send_json(
                                ws,
                                {
                                    "type": "timeseries_data",
                                    "request_id": req_id,
                                    "session_id": sess.session_id,
                                    "node_id": node_id,
                                    "revision": sess.revision,
                                    "series": series,
                                },
                            )

                        elif mtype == "avatar_pose":
                            if conn.session_id:
                                sess = sm.update_pose(
                                    conn.session_id,
                                    user_id,
                                    pos=data.get("pos", []),
                                    rot_y=float(data.get("rot_y", 0.0)),
                                    view=str(data.get("view", "street")),
                                )
                                if sess and sess.mode == "multi":
                                    await _broadcast_avatars(conn.session_id)

                        elif mtype == "privacy_pause":
                            if conn.session_id:
                                paused = bool(data.get("paused", True))
                                sm.set_paused(conn.session_id, user_id, paused)
                                await _broadcast_session(conn.session_id, "privacy_pause", request_id=req_id)
                                await _broadcast_avatars(conn.session_id)

                        elif mtype == "list_sessions":
                            await _send_json(
                                ws,
                                {
                                    "type": "sessions_list",
                                    "request_id": req_id,
                                    "sessions": sm.list_sessions(),
                                },
                            )

                        elif mtype == "switch_session":
                            sid = str(data.get("session_id", "DEMO-01"))
                            mode = data.get("mode", "multi")
                            role = data.get("role", conn.role)
                            sess = sm.join(user_id=user_id, session_id=sid, mode=mode, role=role)
                            conn.role = role
                            _attach_to_session(conn, sess.session_id)
                            await _send_json(ws, sess.snapshot_payload(user_id, "switch_session", req_id))
                            await _broadcast_avatars(sess.session_id)

                        elif mtype == "reset_scenario":
                            if not conn.session_id:
                                raise ValueError("Session not initialized")
                            sess = sm.reset(conn.session_id, user_id)
                            await _broadcast_session(sess.session_id, "reset_scenario", request_id=req_id)

                        else:
                            await _send_json(
                                ws,
                                {
                                    "type": "error",
                                    "request_id": req_id,
                                    "code": "unknown_type",
                                    "message_de": f"Unbekannter Nachrichtentyp: {mtype}",
                                    "message_en": f"Unknown message type: {mtype}",
                                },
                            )

                    except ValueError as exc:
                        await _send_json(
                            ws,
                            {
                                "type": "error",
                                "request_id": req_id,
                                "code": "bad_request",
                                "message_de": f"Ungültige Anfrage: {exc}",
                                "message_en": f"Bad request: {exc}",
                            },
                        )

                elif msg.type == WSMsgType.ERROR:
                    break
        finally:
            sid = conn.session_id
            clients.pop(user_id, None)
            if sid:
                s_set = session_clients.get(sid)
                if s_set:
                    s_set.discard(user_id)
                    if not s_set:
                        session_clients.pop(sid, None)
                sm.leave(user_id, sid)
                if sm.get(sid):
                    await _broadcast_avatars(sid)
                    await _broadcast_session(sid, "participant_left")

        return ws

    async def health_handler(_request: web.Request) -> web.Response:
        return web.json_response(
            {
                "status": "ok",
                "sessions": len(sm.sessions),
                "clients": len(clients),
                "dist_ready": DIST_DIR.exists(),
            }
        )

    async def sessions_handler(_request: web.Request) -> web.Response:
        return web.json_response({"sessions": sm.list_sessions()})

    async def export_pdf_handler(request: web.Request) -> web.Response:
        sid = request.query.get("session_id", "DEMO-01")
        lang = request.query.get("lang", "de")
        sess = sm.get(sid)
        if not sess:
            return web.json_response({"error": f"Session not found: {sid}"}, status=404)
        pdf_bytes = generate_pdf_report(sess, lang=lang)
        filename = f"verteilnetz_bericht_{sess.session_id}.pdf"
        return web.Response(
            body=pdf_bytes,
            content_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )

    async def export_xlsx_handler(request: web.Request) -> web.Response:
        sid = request.query.get("session_id", "DEMO-01")
        lang = request.query.get("lang", "de")
        sess = sm.get(sid)
        if not sess:
            return web.json_response({"error": f"Session not found: {sid}"}, status=404)
        xlsx_bytes = generate_xlsx_report(sess, lang=lang)
        filename = f"verteilnetz_daten_{sess.session_id}.xlsx"
        return web.Response(
            body=xlsx_bytes,
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )

    async def index_handler(_request: web.Request) -> web.StreamResponse:
        idx = DIST_DIR / "index.html"
        if idx.exists():
            return web.FileResponse(idx)
        return web.Response(
            text="Frontend not built yet. Run: cd prototype-webxr && npm run build",
            status=503,
        )

    app.router.add_get("/ws", ws_handler)
    app.router.add_get("/api/health", health_handler)
    app.router.add_get("/api/sessions", sessions_handler)
    app.router.add_get("/api/export/pdf", export_pdf_handler)
    app.router.add_get("/api/export/xlsx", export_xlsx_handler)
    app.router.add_get("/", index_handler)
    if (DIST_DIR / "assets").exists():
        app.router.add_static("/assets", DIST_DIR / "assets", show_index=False)

    return app


async def run_dual_servers(
    host: str,
    http_port: int,
    https_port: int,
    cert_file: Optional[str],
    key_file: Optional[str],
) -> None:
    app = create_app()
    runner = web.AppRunner(app)
    await runner.setup()

    sites = []
    http_site = web.TCPSite(runner, host, http_port)
    await http_site.start()
    sites.append(f"http://{host}:{http_port}")

    if cert_file and key_file and os.path.exists(cert_file) and os.path.exists(key_file):
        ssl_ctx = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
        ssl_ctx.load_cert_chain(certfile=cert_file, keyfile=key_file)
        https_site = web.TCPSite(runner, host, https_port, ssl_context=ssl_ctx)
        await https_site.start()
        sites.append(f"https://{host}:{https_port}")

    print("VR-Energiewende Backend läuft auf:", flush=True)
    for s in sites:
        print(f"  -> {s}", flush=True)

    stop_event = asyncio.Event()
    try:
        await stop_event.wait()
    except (KeyboardInterrupt, asyncio.CancelledError):
        pass
    finally:
        await runner.cleanup()


def main() -> None:
    parser = argparse.ArgumentParser(description="VR Energy Transition Distribution Grid Backend")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--http-port", type=int, default=8080)
    parser.add_argument("--https-port", type=int, default=8443)
    parser.add_argument("--cert", default="")
    parser.add_argument("--key", default="")
    args = parser.parse_args()

    try:
        asyncio.run(
            run_dual_servers(
                args.host,
                args.http_port,
                args.https_port,
                args.cert or None,
                args.key or None,
            )
        )
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
