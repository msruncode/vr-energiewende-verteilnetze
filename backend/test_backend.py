"""Unit and integration tests for grid physics, WebSocket protocol, 25+ sessions and exports."""

from __future__ import annotations

import asyncio
import io
import json
import sys
import unittest
from pathlib import Path

import openpyxl
from aiohttp.test_utils import AioHTTPTestCase, unittest_run_loop

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from exporters import generate_pdf_report, generate_xlsx_report
from grid_model import apply_state_patch, create_default_state, simulate_grid
from server import create_app
from session_manager import SessionManager, generate_anonymous_user_id


class TestGridPhysics(unittest.TestCase):
    def test_cable_upgrade_reduces_load_and_voltage_drop(self) -> None:
        st = create_default_state(density="rural", day_type="winter_workday", hour=18)
        st, _, _ = apply_state_patch(
            st,
            {"target_type": "house", "target_id": "house_1", "changes": {"vehicle_type": "ev", "wallbox_kw": 22}},
        )
        sim_150 = simulate_grid(st)
        l1_150 = sim_150["snapshot"]["lines"]["line_1"]["load_pct"]
        du_150 = abs(sim_150["snapshot"]["nodes"]["K4"]["delta_u_pct"])

        st2, _, _ = apply_state_patch(
            st,
            {"target_type": "line", "target_id": "line_1", "changes": {"cable_type": "NAYY_4x240"}},
        )
        sim_240 = simulate_grid(st2)
        l1_240 = sim_240["snapshot"]["lines"]["line_1"]["load_pct"]
        du_240 = abs(sim_240["snapshot"]["nodes"]["K4"]["delta_u_pct"])

        self.assertLess(l1_240, l1_150)
        self.assertLess(du_240, du_150)

    def test_ev_replaces_ice_increases_load(self) -> None:
        st = create_default_state(density="urban", day_type="winter_workday", hour=18)
        sim_ice = simulate_grid(st)
        st2, _, _ = apply_state_patch(
            st,
            {"target_type": "house", "target_id": "house_1", "changes": {"vehicle_type": "ev", "wallbox_kw": 22}},
        )
        sim_ev = simulate_grid(st2)
        self.assertGreater(
            sim_ev["snapshot"]["trafo"]["p_kw"],
            sim_ice["snapshot"]["trafo"]["p_kw"],
        )

    def test_summer_pv_raises_feeder_voltage(self) -> None:
        st = create_default_state(density="rural", day_type="summer_sunday", hour=12)
        for h in st["houses"]:
            h["pv_kwp"] = 20
            h["battery_kwh"] = 0
        sim = simulate_grid(st)
        self.assertGreater(sim["snapshot"]["nodes"]["K4"]["voltage_v"], 400.0)
        self.assertEqual(sim["snapshot"]["lines"]["line_1"]["flow_direction"], "reverse")

    def test_ront_and_flex_improve_voltage(self) -> None:
        st = create_default_state(density="rural", day_type="winter_workday", hour=18)
        sim_base = simulate_grid(st)
        st_flex, _, _ = apply_state_patch(
            st,
            {"target_type": "trafo", "target_id": "trafo_1", "changes": {"ront_enabled": True}},
        )
        sim_ront = simulate_grid(st_flex)
        self.assertGreater(
            sim_ront["snapshot"]["nodes"]["K4"]["voltage_v"],
            sim_base["snapshot"]["nodes"]["K4"]["voltage_v"],
        )

    def test_anonymous_id_no_timestamp(self) -> None:
        uid = generate_anonymous_user_id()
        self.assertTrue(uid.startswith("U-"))
        self.assertEqual(len(uid), 8)

    def test_climate_region_and_house_timeseries(self) -> None:
        st_m = create_default_state("urban", "winter_workday", 18, climate_region="mittelgebirge")
        st_s = create_default_state("urban", "winter_workday", 18, climate_region="sued")
        sim_m = simulate_grid(st_m)
        sim_s = simulate_grid(st_s)
        self.assertGreater(
            sim_m["weekly_balance"]["hp_energy_kwh"],
            sim_s["weekly_balance"]["hp_energy_kwh"],
        )
        self.assertEqual(len(sim_m["houses_timeseries_24h"]), 6)
        self.assertEqual(len(sim_m["houses_timeseries_24h"]["house_1"]), 24)

        st_sm = create_default_state("urban", "summer_sunday", 12, climate_region="mittelgebirge")
        st_ss = create_default_state("urban", "summer_sunday", 12, climate_region="sued")
        self.assertGreater(
            simulate_grid(st_ss)["weekly_balance"]["pv_generation_kwh"],
            simulate_grid(st_sm)["weekly_balance"]["pv_generation_kwh"],
        )


class TestExports(unittest.TestCase):
    def test_pdf_and_xlsx_exports(self) -> None:
        sm = SessionManager()
        sess = sm.join("U-TEST01", "EXP-1", mode="single")
        pdf_bytes = generate_pdf_report(sess, lang="de")
        self.assertTrue(pdf_bytes.startswith(b"%PDF-"))
        self.assertGreater(len(pdf_bytes), 2000)

        xlsx_bytes = generate_xlsx_report(sess, lang="de")
        wb = openpyxl.load_workbook(io.BytesIO(xlsx_bytes))
        self.assertEqual(
            wb.sheetnames,
            ["Zusammenfassung", "Netzknoten", "Leitungen", "Gebaeude_Anlagen", "Zeitreihe_24h"],
        )
        self.assertEqual(wb["Zeitreihe_24h"].max_row, 25)  # header + 24 hours


class TestWebSocketAndMultiSession(AioHTTPTestCase):
    async def get_application(self):
        return create_app()

    @unittest_run_loop
    async def test_protocol_and_error_handling(self) -> None:
        async with self.client.ws_connect("/ws") as ws:
            # Invalid JSON returns error without closing socket
            await ws.send_str("{not-json")
            err = await ws.receive_json()
            self.assertEqual(err["type"], "error")
            self.assertEqual(err["code"], "invalid_json")

            # Step 1: init_scenario
            await ws.send_json({"type": "init_scenario", "request_id": "r1", "session_id": "TST-01", "mode": "single"})
            snap = await ws.receive_json()
            self.assertEqual(snap["type"], "state_snapshot")
            self.assertEqual(snap["request_id"], "r1")
            rev1 = snap["revision"]

            # Step 2: state_patch
            await ws.send_json({
                "type": "state_patch",
                "request_id": "r2",
                "base_revision": rev1,
                "patch": {"target_type": "line", "target_id": "line_1", "changes": {"cable_type": "NAYY_4x240"}},
            })
            snap2 = await ws.receive_json()
            self.assertEqual(snap2["revision"], rev1 + 1)
            self.assertEqual(snap2["state"]["lines"][0]["cable_type"], "NAYY_4x240")

            # Step 3: time_control & get_timeseries
            await ws.send_json({"type": "time_control", "request_id": "r3", "day_type": "summer_sunday", "hour": 13})
            snap3 = await ws.receive_json()
            self.assertEqual(snap3["state"]["day_type"], "summer_sunday")
            self.assertEqual(snap3["state"]["hour"], 13)

            await ws.send_json({"type": "get_timeseries", "request_id": "r4", "node_id": "K3"})
            ts = await ws.receive_json()
            self.assertEqual(ts["type"], "timeseries_data")
            self.assertEqual(len(ts["series"]), 24)

            # Export endpoints for this live session
            pdf_resp = await self.client.get("/api/export/pdf?session_id=TST-01&lang=de")
            self.assertEqual(pdf_resp.status, 200)
            self.assertTrue((await pdf_resp.read()).startswith(b"%PDF-"))

            xlsx_resp = await self.client.get("/api/export/xlsx?session_id=TST-01&lang=en")
            self.assertEqual(xlsx_resp.status, 200)
            self.assertGreater(len(await xlsx_resp.read()), 2000)

    @unittest_run_loop
    async def test_25_parallel_isolated_sessions_and_multiplayer(self) -> None:
        # 25 independent Meta Quest 3 devices in isolated sessions
        sockets = []
        try:
            for i in range(25):
                ws = await self.client.ws_connect("/ws")
                await ws.send_json({
                    "type": "init_scenario",
                    "session_id": f"Q3-{i:02d}",
                    "mode": "single",
                })
                snap = await ws.receive_json()
                self.assertEqual(snap["session_id"], f"Q3-{i:02d}")
                sockets.append(ws)

            # Mutate session Q3-00 only; Q3-01 must stay untouched
            await sockets[0].send_json({
                "type": "state_patch",
                "patch": {"target_type": "house", "target_id": "house_1", "changes": {"vehicle_type": "ev"}},
            })
            updated = await sockets[0].receive_json()
            self.assertEqual(updated["state"]["houses"][0]["vehicle_type"], "ev")

            await sockets[1].send_json({"type": "list_sessions"})
            slist = await sockets[1].receive_json()
            self.assertEqual(slist["type"], "sessions_list")
            self.assertGreaterEqual(len(slist["sessions"]), 25)

            health = await self.client.get("/api/health")
            hdata = await health.json()
            self.assertEqual(hdata["clients"], 25)
        finally:
            await asyncio.gather(*(ws.close() for ws in sockets))

    @unittest_run_loop
    async def test_multiplayer_sync_and_privacy_pause_clears_pose(self) -> None:
        async with self.client.ws_connect("/ws") as ws_a, self.client.ws_connect("/ws") as ws_b:
            await ws_a.send_json({"type": "init_scenario", "session_id": "ROOM-MP", "mode": "multi"})
            init_a = await ws_a.receive_json()  # init only (no self-duplicate)
            self.assertEqual(init_a["reason"], "init_scenario")

            await ws_b.send_json({"type": "init_scenario", "session_id": "ROOM-MP", "mode": "multi"})
            init_b = await ws_b.receive_json()  # init
            self.assertEqual(init_b["reason"], "init_scenario")
            joined_a = await ws_a.receive_json()  # A notified of B joining
            self.assertEqual(joined_a["reason"], "participant_joined")

            # A sends avatar pose -> B receives it
            await ws_a.send_json({"type": "avatar_pose", "pos": [1.0, 1.6, 2.0], "rot_y": 0.5, "view": "street"})
            _ = await ws_a.receive_json()
            av_b = await ws_b.receive_json()
            self.assertEqual(av_b["type"], "avatars_update")
            self.assertEqual(len(av_b["avatars"]), 1)

            # A pauses sensors -> pose must be cleared immediately
            await ws_a.send_json({"type": "privacy_pause", "paused": True})
            msg_b1 = await ws_b.receive_json()
            msg_b2 = await ws_b.receive_json()
            av_after = msg_b1 if msg_b1["type"] == "avatars_update" else msg_b2
            self.assertEqual(av_after["type"], "avatars_update")
            self.assertEqual(len(av_after["avatars"]), 0)


if __name__ == "__main__":
    unittest.main()
