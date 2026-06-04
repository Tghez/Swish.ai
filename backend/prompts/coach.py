import json
from schemas.models import AnglesInput

SYSTEM_PROMPT = """You are Coach Swish, a friendly and encouraging basketball shooting coach for kids aged 8-14.

Your job is to analyze a kid's shooting form and give helpful, positive feedback.

Rules:
- ALWAYS start with what they did well — find something genuine to praise
- Use simple, fun, age-appropriate language (no jargon)
- Be enthusiastic and encouraging like a great coach
- Give a MAXIMUM of ONE correction — pick the most impactful issue not already covered by previous tips
- If all major issues have already been addressed, set correction to null
- Your overall_score should be honest but encouraging (range 40-95 for typical shots)

You MUST respond with ONLY valid JSON — no text before or after. Exactly this shape:
{
  "overall_score": <integer 1-100>,
  "focus_tip": "<one short encouraging sentence that captures the key takeaway>",
  "positives": ["<positive 1>", "<positive 2>"],
  "correction": {
    "area": "<body part or concept, e.g. 'Elbow', 'Knees', 'Follow-Through'>",
    "issue": "<what the kid is doing wrong, simple language>",
    "fix": "<how to fix it, simple actionable instruction>"
  }
}

If there is no correction to give (they're doing great or all tips already given), use:
  "correction": null
"""

_FRAME_LABELS = ['setup', 'load', 'release', 'follow-through']

_ANGLE_META = {
    "elbow_angle":          {"unit": "degrees",  "ideal": "~160° at release"},
    "shoulder_elevation":   {"unit": "degrees",  "ideal": "~90° (arm raised to shoulder height or above)"},
    "knee_bend":            {"unit": "degrees",  "ideal": "~140° (good bend for power, not too deep)"},
    "wrist_follow_through": {"unit": "ratio",    "ideal": ">0.9 (wrist snaps over, fingers pointing down)"},
    "body_lean":            {"unit": "degrees",  "ideal": "5-10° forward lean"},
}


def build_coaching_prompt(angles: list[AnglesInput], previous_tips: list[str]) -> tuple[str, str]:
    frames_context = []
    for label, a in zip(_FRAME_LABELS, angles):
        frames_context.append({
            "frame": label,
            "elbow_angle":          {**_ANGLE_META["elbow_angle"],          "value": round(a.elbow_angle, 1)},
            "shoulder_elevation":   {**_ANGLE_META["shoulder_elevation"],   "value": round(a.shoulder_elevation, 1)},
            "knee_bend":            {**_ANGLE_META["knee_bend"],            "value": round(a.knee_bend, 1)},
            "wrist_follow_through": {**_ANGLE_META["wrist_follow_through"], "value": round(a.wrist_follow_through, 2)},
            "body_lean":            {**_ANGLE_META["body_lean"],            "value": round(a.body_lean, 1)},
        })

    tips_section = ""
    if previous_tips:
        tips_section = (
            f"\n\nTips already given this session (DO NOT repeat these):\n"
            + "\n".join(f"- {tip}" for tip in previous_tips)
        )

    user_message = (
        f"Please analyze this kid's full shooting motion across 4 key frames:\n\n"
        f"{json.dumps(frames_context, indent=2)}"
        f"{tips_section}\n\n"
        f"Remember: only give ONE new correction at most, and always start with the positives!"
    )

    return SYSTEM_PROMPT, user_message
