"""Parse LLM-generated plan JSON into database models."""

from datetime import date, timedelta
from typing import Any

from sqlmodel import Session

from trainpath.models import Discipline, Event, GenerationSource, Phase, Plan, PlannedSession, Week


def create_plan_from_llm_json(
    session: Session,
    event: Event,
    disciplines: list[Discipline],
    llm_data: dict[str, Any],
    raw_response: str,
    provider: str,
) -> Plan:
    """Create Plan/Phase/Week/Session records from parsed LLM JSON."""
    plan = Plan(
        event_id=event.id,
        generation_source=GenerationSource.LLM,
        llm_model=provider,
        user_constraints="{}",
        raw_llm_response=raw_response,
        is_active=True,
    )
    session.add(plan)
    session.flush()

    disc_map = {d.name.lower(): d.id for d in disciplines}

    # Create phases
    phase_map: dict[str, Phase] = {}
    for p_def in llm_data.get("phases", []):
        phase = Phase(
            plan_id=plan.id,
            name=p_def.get("name", "Phase"),
            order=len(phase_map) + 1,
            start_week=p_def.get("start_week", 1),
            end_week=p_def.get("end_week", 1),
            focus=p_def.get("focus", ""),
            target_volume_hours=7.0,
        )
        session.add(phase)
        phase_map[phase.name] = phase

    session.flush()

    # Build phase lookup by week number
    def phase_for_week(wn: int) -> Phase | None:
        for p in phase_map.values():
            if p.start_week <= wn <= p.end_week:
                return p
        return None

    # Create weeks and sessions
    for w_def in llm_data.get("weeks", []):
        wn = w_def.get("week_number", 1)
        phase = phase_for_week(wn)

        week = Week(
            plan_id=plan.id,
            phase_id=phase.id if phase else None,
            week_number=wn,
            start_date=date.today() + timedelta(weeks=wn - 1),
            is_recovery=w_def.get("is_recovery", False),
            target_volume_hours=7.0,
        )
        session.add(week)
        session.flush()

        for s_def in w_def.get("sessions", []):
            disc_name = s_def.get("discipline_name", "")
            disc_id = disc_map.get(disc_name.lower()) if disc_name else None
            day_offset = s_def.get("day_offset", 0)
            session_type = s_def.get("session_type", "")

            if session_type == "rest" or (not disc_id and not session_type):
                continue

            ps = PlannedSession(
                week_id=week.id,
                plan_id=plan.id,
                scheduled_date=week.start_date + timedelta(days=day_offset),
                discipline_id=disc_id,
                session_type=session_type,
                title=s_def.get("title", "Session"),
                description=s_def.get("description", ""),
                target_duration_sec=(s_def.get("duration_min") or 0) * 60,
            )
            session.add(ps)

    session.commit()
    session.refresh(plan)
    return plan
