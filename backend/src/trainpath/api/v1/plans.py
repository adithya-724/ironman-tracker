"""Plan generation and retrieval endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from trainpath.config import get_settings
from trainpath.db import get_session
from trainpath.models import Plan, Week, PlannedSession
from trainpath.services.llm_client import DEFAULT_MODELS, generate_plan_with_llm
from trainpath.services.llm_plan_parser import create_plan_from_llm_json
from trainpath.services.plan_generator import generate_plan

router = APIRouter(tags=["plans"])


class PlanGenerateRequest(BaseModel):
    event_id: int
    constraints: dict | None = None


@router.get("/plans/active")
def get_active_plan(session: Session = Depends(get_session)) -> Plan | None:
    stmt = select(Plan).where(Plan.is_active == True).order_by(Plan.generated_at.desc()).limit(1)
    return session.exec(stmt).first()


@router.post("/plans/generate")
def generate_plan_endpoint(
    data: PlanGenerateRequest,
    session: Session = Depends(get_session),
) -> Plan:
    from trainpath.models import Event, Discipline

    event = session.get(Event, data.event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    disciplines = list(session.exec(select(Discipline).where(Discipline.event_id == data.event_id)))
    if not disciplines:
        raise HTTPException(status_code=400, detail="No disciplines for event")

    # Deactivate existing plans
    for plan in session.exec(select(Plan).where(Plan.event_id == data.event_id)):
        plan.is_active = False
        session.add(plan)
    session.commit()

    # Try LLM if configured
    cfg = get_settings()
    if cfg.llm_api_key or cfg.llm_base_url:
        try:
            model = cfg.llm_plan_model or DEFAULT_MODELS["plan"].get(cfg.llm_provider)
            llm_data, raw = generate_plan_with_llm(
                provider=cfg.llm_provider,
                api_key=cfg.llm_api_key,
                event=event,
                disciplines=disciplines,
                constraints=data.constraints,
                model=model,
                base_url=cfg.llm_base_url,
            )
            return create_plan_from_llm_json(
                session=session,
                event=event,
                disciplines=disciplines,
                llm_data=llm_data,
                raw_response=raw,
                provider=cfg.llm_provider,
            )
        except Exception as exc:
            import logging
            logging.getLogger(__name__).warning("LLM plan generation failed, falling back to template: %s", exc)

    return generate_plan(session=session, event=event, disciplines=disciplines, constraints=data.constraints or {})


@router.get("/plans/{plan_id}/weeks")
def list_plan_weeks(plan_id: int, session: Session = Depends(get_session)) -> list[Week]:
    stmt = select(Week).where(Week.plan_id == plan_id).order_by(Week.week_number)
    return list(session.exec(stmt))


@router.get("/plans/{plan_id}/sessions")
def list_plan_sessions(
    plan_id: int,
    from_date: str | None = None,
    to_date: str | None = None,
    session: Session = Depends(get_session),
) -> list[PlannedSession]:
    stmt = select(PlannedSession).where(PlannedSession.plan_id == plan_id)
    if from_date:
        stmt = stmt.where(PlannedSession.scheduled_date >= from_date)
    if to_date:
        stmt = stmt.where(PlannedSession.scheduled_date <= to_date)
    stmt = stmt.order_by(PlannedSession.scheduled_date)
    return list(session.exec(stmt))
