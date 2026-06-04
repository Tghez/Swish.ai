from typing import Any

sessions: dict[str, list[dict[str, Any]]] = {}


def create_session(session_id: str) -> None:
    sessions[session_id] = []


def get_session(session_id: str) -> list[dict[str, Any]] | None:
    return sessions.get(session_id)


def append_shot(session_id: str, shot: dict[str, Any]) -> None:
    if session_id not in sessions:
        sessions[session_id] = []
    sessions[session_id].append(shot)
