"""AI Coach endpoints."""

import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from trainpath.config import get_settings
from trainpath.db import get_session
from trainpath.models.coach import CoachMemory, CoachMessage
from trainpath.services.coach_context import build_system_prompt, load_history
from trainpath.services.llm_client import DEFAULT_MODELS, LLMProviderError, call_llm

logger = logging.getLogger(__name__)

router = APIRouter(tags=["coach"])

_MEMORY_UPDATE_PROMPT = """\
Review the current athlete memory below and the new conversation turn.
If any new facts, goals, concerns, or milestones worth remembering long-term were mentioned,
return the updated memory as plain text (max 1500 tokens, replace/update facts rather than appending).
If nothing significant was said, return the memory unchanged. Return ONLY the memory text, no preamble.

Current memory:
{memory}

New turn:
User: {user_message}
Coach: {coach_reply}"""


class CoachChatRequest(BaseModel):
    event_id: int
    message: str


class CoachChatResponse(BaseModel):
    reply: str


@router.post("/coach/chat")
def coach_chat(
    data: CoachChatRequest,
    session: Session = Depends(get_session),
) -> CoachChatResponse:
    cfg = get_settings()
    if not cfg.llm_api_key and not cfg.llm_base_url:
        raise HTTPException(
            status_code=400,
            detail="LLM not configured. Set TRAINPATH_LLM_API_KEY in your .env file.",
        )

    system = build_system_prompt(session, data.event_id)
    history = load_history(session, data.event_id)
    messages = [*history, {"role": "user", "content": data.message}]

    model = cfg.llm_coach_model or DEFAULT_MODELS["coach"].get(cfg.llm_provider, "gpt-4.1-mini")

    try:
        reply = call_llm(
            provider=cfg.llm_provider,
            api_key=cfg.llm_api_key,
            model=model,
            system=system,
            messages=messages,
            base_url=cfg.llm_base_url,
        )
    except LLMProviderError as exc:
        logger.warning("Coach LLM call failed: %s", exc.detail)
        raise HTTPException(
            status_code=502,
            detail=f"LLM provider error: {exc.detail}",
        ) from exc

    # Persist both turns
    session.add(CoachMessage(event_id=data.event_id, role="user", content=data.message))
    session.add(CoachMessage(event_id=data.event_id, role="coach", content=reply))
    session.commit()

    # Update memory (fire-and-forget — failure must not affect the response)
    _try_update_memory(session, data.event_id, data.message, reply)

    return CoachChatResponse(reply=reply)


@router.get("/coach/messages")
def get_coach_messages(
    event_id: int,
    session: Session = Depends(get_session),
) -> list[CoachMessage]:
    return list(
        session.exec(
            select(CoachMessage)
            .where(CoachMessage.event_id == event_id)
            .order_by(CoachMessage.created_at.asc())
            .limit(50)
        ).all()
    )


def _try_update_memory(session: Session, event_id: int, user_message: str, reply: str) -> None:
    try:
        cfg = get_settings()
        mem = session.exec(
            select(CoachMemory).where(CoachMemory.event_id == event_id)
        ).first()
        current_memory = mem.content if mem else ""

        prompt = _MEMORY_UPDATE_PROMPT.format(
            memory=current_memory or "(empty)",
            user_message=user_message,
            coach_reply=reply,
        )
        model = cfg.llm_coach_model or DEFAULT_MODELS["coach"].get(cfg.llm_provider, "gpt-4.1-mini")
        updated = call_llm(
            provider=cfg.llm_provider,
            api_key=cfg.llm_api_key,
            model=model,
            system="You are a memory curator for a coaching system.",
            messages=[{"role": "user", "content": prompt}],
            base_url=cfg.llm_base_url,
        )

        if mem:
            mem.content = updated
            mem.updated_at = datetime.utcnow()
            session.add(mem)
        else:
            session.add(CoachMemory(event_id=event_id, content=updated))
        session.commit()
    except Exception:
        logger.exception("Memory update failed (non-fatal)")
