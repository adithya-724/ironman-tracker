"""Assemble LLM context for the AI coach from DB data and static files."""

from datetime import date, timedelta
from pathlib import Path
from typing import Any

from sqlmodel import Session, select

from trainpath.models import Activity, Discipline, HabitLog, Plan, PlannedSession
from trainpath.models.coach import CoachMemory

_SOUL_PATH = Path(__file__).resolve().parent.parent.parent.parent / "data" / "coach_soul.md"
_MAX_HISTORY_TURNS = 20
_MAX_MEMORY_TOKENS_APPROX = 1500  # enforced by memory update prompt, not truncated here


def load_soul() -> str:
    if _SOUL_PATH.exists():
        return _SOUL_PATH.read_text(encoding="utf-8").strip()
    return "You are a helpful triathlon coach."


def load_memory(session: Session, event_id: int) -> str:
    mem = session.exec(
        select(CoachMemory).where(CoachMemory.event_id == event_id)
    ).first()
    return mem.content if mem else ""


def _athlete_snapshot(session: Session, event_id: int) -> str:
    from trainpath.models import Event

    event = session.get(Event, event_id)
    if not event:
        return ""

    today = date.today()
    weeks_until = max(0, (event.event_date - today).days // 7)

    lines = [
        f"Event: {event.name}, {event.event_type}, {event.event_date} ({weeks_until} weeks away)",
    ]

    # Current phase from active plan
    active_plan = session.exec(
        select(Plan)
        .where(Plan.event_id == event_id)
        .where(Plan.is_active == True)  # noqa: E712
        .order_by(Plan.generated_at.desc())
        .limit(1)
    ).first()

    if active_plan and active_plan.phases:
        current_phase = next(
            (p for p in active_plan.phases if p.start_week <= weeks_until <= p.end_week),
            active_plan.phases[0] if active_plan.phases else None,
        )
        if current_phase:
            lines.append(f"Current phase: {current_phase.name} — {current_phase.focus}")

    # Upcoming sessions (next 14 days)
    if active_plan:
        upcoming_stmt = (
            select(PlannedSession, Discipline)
            .join(Discipline, PlannedSession.discipline_id == Discipline.id, isouter=True)
            .where(PlannedSession.plan_id == active_plan.id)
            .where(PlannedSession.scheduled_date >= today)
            .where(PlannedSession.scheduled_date <= today + timedelta(days=14))
            .order_by(PlannedSession.scheduled_date)
        )
        upcoming = session.exec(upcoming_stmt).all()

        if upcoming:
            lines.append("\nUpcoming sessions (next 14 days):")
            for ps, disc in upcoming:
                dur = f"{ps.target_duration_sec // 60}min" if ps.target_duration_sec else "—"
                disc_name = disc.name if disc else "—"
                lines.append(f"  {ps.scheduled_date} | {disc_name} | {ps.session_type} | {dur}")
                if ps.description:
                    lines.append(f"    → {ps.description}")

    # Recent activities (last 14 days)
    recent_acts = session.exec(
        select(Activity, Discipline)
        .join(Discipline, Activity.discipline_id == Discipline.id, isouter=True)
        .where(Activity.start_time >= today - timedelta(days=14))
        .order_by(Activity.start_time.desc())
    ).all()

    if recent_acts:
        lines.append("\nRecent activities (last 14 days):")
        for act, disc in recent_acts:
            disc_name = disc.name if disc else "Unknown"
            dist = f"{act.distance_m / 1000:.1f}km" if act.distance_m else f"{act.duration_sec // 60}min"
            lines.append(f"  {act.start_time.date()} | {disc_name} | {dist}")

    # Recent habits (last 7 days)
    recent_habits = session.exec(
        select(HabitLog)
        .where(HabitLog.log_date >= today - timedelta(days=7))
        .order_by(HabitLog.log_date.desc())
    ).all()

    if recent_habits:
        lines.append("\nRecent habits (last 7 days):")
        for h in recent_habits:
            parts = [str(h.log_date)]
            if h.sleep_hours is not None:
                parts.append(f"sleep {h.sleep_hours}h")
            if h.mood is not None:
                parts.append(f"mood {h.mood}/5")
            if h.weight_kg is not None:
                parts.append(f"weight {h.weight_kg}kg")
            lines.append("  " + " | ".join(parts))

    return "\n".join(lines)


_FORMATTING_REMINDER = """\
Output formatting reminder:
- Use markdown: **bold headers**, bullet lists, emojis for disciplines
- Group sessions by day or discipline, never as a plain numbered wall of text
- Keep bullets scannable: one idea per bullet, 2-3 sentences max
- End with a **Bottom line** or **Action** bullet when giving direction"""


def build_system_prompt(session: Session, event_id: int) -> str:
    soul = load_soul()
    memory = load_memory(session, event_id)
    snapshot = _athlete_snapshot(session, event_id)

    parts = [soul]
    if memory:
        parts.append(f"\n[ATHLETE MEMORY]\n{memory}")
    if snapshot:
        parts.append(f"\n[ATHLETE SNAPSHOT]\n{snapshot}")
    parts.append(f"\n{_FORMATTING_REMINDER}")

    return "\n".join(parts)


def load_history(session: Session, event_id: int) -> list[dict[str, str]]:
    from trainpath.models.coach import CoachMessage

    messages = session.exec(
        select(CoachMessage)
        .where(CoachMessage.event_id == event_id)
        .order_by(CoachMessage.created_at.desc())
        .limit(_MAX_HISTORY_TURNS)
    ).all()
    # Reverse to chronological order
    return [{"role": "assistant" if m.role == "coach" else m.role, "content": m.content} for m in reversed(messages)]
