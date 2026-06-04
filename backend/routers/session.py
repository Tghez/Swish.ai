import uuid
from fastapi import APIRouter, HTTPException
from schemas.models import NewSessionResponse
import session_store

router = APIRouter()


@router.post("/session/new", response_model=NewSessionResponse)
async def new_session() -> NewSessionResponse:
    session_id = str(uuid.uuid4())
    session_store.create_session(session_id)
    return NewSessionResponse(session_id=session_id)


@router.get("/session/{session_id}")
async def get_session(session_id: str) -> list:
    shots = session_store.get_session(session_id)
    if shots is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return shots
