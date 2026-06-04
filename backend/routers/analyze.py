from fastapi import APIRouter, HTTPException
from schemas.models import AnalyzeRequest, AnalyzeResponse, Correction
from coaching_graph import coaching_graph
import session_store

router = APIRouter()


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_shot(req: AnalyzeRequest) -> AnalyzeResponse:
    try:
        final_state = await coaching_graph.ainvoke({
            "angles": req.angles,
            "previous_tips": req.previous_tips,
            "messages": [],
            "raw_response": "",
            "result": None,
        })
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))

    data = final_state["result"]

    correction = None
    if data.get("correction"):
        correction = Correction(**data["correction"])

    response = AnalyzeResponse(
        overall_score=int(data["overall_score"]),
        focus_tip=data["focus_tip"],
        positives=data["positives"],
        correction=correction,
    )

    session_store.append_shot(
        req.session_id,
        {"shot_number": req.shot_number, **response.model_dump()},
    )

    return response
