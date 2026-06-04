import json
from typing import TypedDict, Any

from langchain_anthropic import ChatAnthropic
from langchain_core.messages import SystemMessage, HumanMessage, BaseMessage
from langgraph.graph import StateGraph, END

from prompts.coach import build_coaching_prompt


class CoachingState(TypedDict):
    angles: list[Any]   # 4 AnglesInput objects: setup, load, release, follow-through
    previous_tips: list[str]
    messages: list[BaseMessage]
    raw_response: str
    result: dict | None


_llm = ChatAnthropic(model="claude-sonnet-4-5", max_tokens=512)


def prepare_messages(state: CoachingState) -> dict:
    system_prompt, user_message = build_coaching_prompt(
        state["angles"], state["previous_tips"]
    )
    return {
        "messages": [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_message),
        ]
    }


def call_coach(state: CoachingState) -> dict:
    response = _llm.invoke(state["messages"])
    return {"raw_response": response.content}


def parse_response(state: CoachingState) -> dict:
    raw = state["raw_response"].strip()
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        start = raw.find("{")
        end = raw.rfind("}") + 1
        if start == -1 or end == 0:
            raise ValueError(f"Could not parse JSON from LLM response: {raw[:200]}")
        data = json.loads(raw[start:end])
    return {"result": data}


_builder = StateGraph(CoachingState)
_builder.add_node("prepare_messages", prepare_messages)
_builder.add_node("call_coach", call_coach)
_builder.add_node("parse_response", parse_response)
_builder.set_entry_point("prepare_messages")
_builder.add_edge("prepare_messages", "call_coach")
_builder.add_edge("call_coach", "parse_response")
_builder.add_edge("parse_response", END)

coaching_graph = _builder.compile()
