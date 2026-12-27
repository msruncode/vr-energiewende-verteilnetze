"""Multi-tenant, DSGVO-compliant session manager for 25+ concurrent VR/Desktop devices."""

from __future__ import annotations

import secrets
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from grid_model import apply_state_patch, create_default_state, simulate_grid


def generate_anonymous_user_id() -> str:
    """Generate a random pseudonymized ID WITHOUT timestamp or PII (GDPR / privacy by design)."""
    return f"U-{secrets.token_hex(3).upper()}"


@dataclass
class Participant:
    user_id: str
    role: str = "student"  # "student" | "lecturer"
    paused: bool = False
    pose: Optional[Dict[str, Any]] = None  # RAM-only, cleared on pause/disconnect


@dataclass
class GridSession:
    session_id: str
    mode: str = "single"  # "single" | "multi"
    revision: int = 1
    state: Dict[str, Any] = field(default_factory=create_default_state)
    simulation: Dict[str, Any] = field(default_factory=dict)
    last_change: Optional[Dict[str, Any]] = None
    participants: Dict[str, Participant] = field(default_factory=dict)

    def __post_init__(self) -> None:
        if not self.simulation:
            self.simulation = simulate_grid(self.state)

    def participant_summary(self) -> List[Dict[str, Any]]:
        return [
            {"user_id": p.user_id, "role": p.role, "paused": p.paused}
            for p in self.participants.values()
        ]

    def avatars_payload(self) -> List[Dict[str, Any]]:
        return [
            {
                "user_id": p.user_id,
                "role": p.role,
                "pos": p.pose["pos"],
                "rot_y": p.pose["rot_y"],
                "view": p.pose.get("view", "street"),
            }
            for p in self.participants.values()
            if p.pose is not None and not p.paused
        ]

    def snapshot_payload(self, user_id: str, reason: str, request_id: Optional[str] = None) -> Dict[str, Any]:
        payload: Dict[str, Any] = {
            "type": "state_snapshot",
            "session_id": self.session_id,
            "mode": self.mode,
            "user_id": user_id,
            "revision": self.revision,
            "reason": reason,
            "last_change": self.last_change,
            "state": self.state,
            "simulation": self.simulation,
            "participants": self.participant_summary(),
        }
        if request_id is not None:
            payload["request_id"] = request_id
        return payload


class SessionManager:
    """In-memory isolated session store with zero persistent personal data."""

    def __init__(self) -> None:
        self.sessions: Dict[str, GridSession] = {}

    def sanitize_session_id(self, raw: Optional[str]) -> str:
        if not raw:
            return f"S-{secrets.token_hex(2).upper()}"
        cleaned = "".join(ch for ch in str(raw).upper() if ch.isalnum() or ch in ("-", "_"))[:24]
        return cleaned or f"S-{secrets.token_hex(2).upper()}"

    def join(
        self,
        user_id: str,
        session_id: Optional[str],
        mode: str = "single",
        role: str = "student",
        density: Optional[str] = None,
        day_type: Optional[str] = None,
        hour: Optional[int] = None,
    ) -> GridSession:
        sid = self.sanitize_session_id(session_id)
        safe_mode = "multi" if mode == "multi" else "single"
        safe_role = "lecturer" if role == "lecturer" else "student"

        sess = self.sessions.get(sid)
        if sess is None:
            state = create_default_state(
                density=density or "urban",
                day_type=day_type or "winter_workday",
                hour=18 if hour is None else hour,
            )
            sess = GridSession(session_id=sid, mode=safe_mode, state=state)
            self.sessions[sid] = sess
        else:
            if safe_mode == "multi":
                sess.mode = "multi"

        sess.participants[user_id] = Participant(user_id=user_id, role=safe_role)
        return sess

    def leave(self, user_id: str, session_id: Optional[str]) -> None:
        if not session_id:
            return
        sess = self.sessions.get(session_id)
        if not sess:
            return
        # DSGVO: delete transient avatar position immediately upon exit
        sess.participants.pop(user_id, None)
        if not sess.participants:
            # Remove ephemeral empty sessions except the shared DEMO-01 showcase
            if session_id != "DEMO-01":
                self.sessions.pop(session_id, None)

    def get(self, session_id: str) -> Optional[GridSession]:
        return self.sessions.get(self.sanitize_session_id(session_id))

    def apply_patch(
        self,
        session_id: str,
        user_id: str,
        patch: Dict[str, Any],
    ) -> Tuple[GridSession, str, str]:
        sess = self.sessions[session_id]
        new_state, summary_de, summary_en = apply_state_patch(sess.state, patch)
        sess.state = new_state
        sess.revision += 1
        sess.simulation = simulate_grid(sess.state)
        sess.last_change = {
            "user_id": user_id,
            "summary_de": summary_de,
            "summary_en": summary_en,
        }
        return sess, summary_de, summary_en

    def set_time(
        self,
        session_id: str,
        user_id: str,
        day_type: Optional[str] = None,
        hour: Optional[int] = None,
    ) -> GridSession:
        changes: Dict[str, Any] = {}
        if day_type is not None:
            changes["day_type"] = day_type
        if hour is not None:
            changes["hour"] = hour
        sess, _, _ = self.apply_patch(
            session_id,
            user_id,
            {"target_type": "grid", "target_id": "grid", "changes": changes},
        )
        return sess

    def reset(self, session_id: str, user_id: str) -> GridSession:
        sess = self.sessions[session_id]
        sess.state = create_default_state()
        sess.revision += 1
        sess.simulation = simulate_grid(sess.state)
        sess.last_change = {
            "user_id": user_id,
            "summary_de": "Szenario auf Ausgangszustand zurückgesetzt",
            "summary_en": "Scenario reset to initial state",
        }
        return sess

    def update_pose(
        self,
        session_id: str,
        user_id: str,
        pos: List[float],
        rot_y: float,
        view: str = "street",
    ) -> Optional[GridSession]:
        sess = self.sessions.get(session_id)
        if not sess:
            return None
        part = sess.participants.get(user_id)
        if not part or part.paused:
            return sess
        if isinstance(pos, list) and len(pos) == 3:
            part.pose = {
                "pos": [round(float(pos[0]), 2), round(float(pos[1]), 2), round(float(pos[2]), 2)],
                "rot_y": round(float(rot_y), 3),
                "view": str(view)[:16],
            }
        return sess

    def set_paused(self, session_id: str, user_id: str, paused: bool) -> Optional[GridSession]:
        sess = self.sessions.get(session_id)
        if not sess:
            return None
        part = sess.participants.get(user_id)
        if part:
            part.paused = bool(paused)
            if part.paused:
                # Immediately discard transient position data when paused
                part.pose = None
        return sess

    def list_sessions(self) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        for sess in self.sessions.values():
            kpis = sess.simulation.get("gamification", {}).get("kpis", {})
            out.append({
                "session_id": sess.session_id,
                "mode": sess.mode,
                "revision": sess.revision,
                "participants_count": len(sess.participants),
                "density": sess.state["density"],
                "day_type": sess.state["day_type"],
                "hour": sess.state["hour"],
                "score": sess.simulation.get("gamification", {}).get("score", 0),
                "grid_stable": kpis.get("grid_stable", True),
                "max_line_load_pct": kpis.get("max_line_load_pct", 0.0),
                "max_abs_delta_u_pct": kpis.get("max_abs_delta_u_pct", 0.0),
            })
        return sorted(out, key=lambda x: x["session_id"])
