from pydantic import BaseModel


class AnglesInput(BaseModel):
    elbow_angle: float
    shoulder_elevation: float
    knee_bend: float
    wrist_follow_through: float
    body_lean: float


class AnalyzeRequest(BaseModel):
    session_id: str
    shot_number: int
    angles: list[AnglesInput]   # 4 key frames: setup, load, release, follow-through
    previous_tips: list[str]


class Correction(BaseModel):
    area: str
    issue: str
    fix: str


class AnalyzeResponse(BaseModel):
    overall_score: int
    focus_tip: str
    positives: list[str]
    correction: Correction | None = None


class NewSessionResponse(BaseModel):
    session_id: str
