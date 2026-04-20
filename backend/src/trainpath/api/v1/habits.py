"""Habit log endpoints."""

from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from trainpath.db import get_session
from trainpath.models import HabitLog

router = APIRouter(tags=["habits"])


@router.get("/habits")
def list_habits(
    from_date: str | None = None,
    to_date: str | None = None,
    session: Session = Depends(get_session),
) -> list[HabitLog]:
    stmt = select(HabitLog)
    if from_date:
        stmt = stmt.where(HabitLog.log_date >= from_date)
    if to_date:
        stmt = stmt.where(HabitLog.log_date <= to_date)
    stmt = stmt.order_by(HabitLog.log_date.desc())
    return list(session.exec(stmt))


@router.post("/habits")
def upsert_habit(habit: HabitLog, session: Session = Depends(get_session)) -> HabitLog:
    stmt = select(HabitLog).where(HabitLog.log_date == habit.log_date)
    existing = session.exec(stmt).first()
    if existing:
        for key, value in habit.model_dump(exclude_unset=True).items():
            setattr(existing, key, value)
        session.add(existing)
        session.commit()
        session.refresh(existing)
        return existing
    session.add(habit)
    session.commit()
    session.refresh(habit)
    return habit
