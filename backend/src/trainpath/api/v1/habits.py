"""Habit log endpoints."""

from datetime import date

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlmodel import Session, select

from trainpath.db import get_session
from trainpath.models import HabitLog

router = APIRouter(tags=["habits"])


class HabitLogCreate(BaseModel):
    log_date: date
    smoke_free: bool | None = None
    sleep_hours: float | None = None
    weight_kg: float | None = None
    mood: int | None = None
    soreness: int | None = None
    notes: str | None = None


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
def upsert_habit(data: HabitLogCreate, session: Session = Depends(get_session)) -> HabitLog:
    stmt = select(HabitLog).where(HabitLog.log_date == data.log_date)
    existing = session.exec(stmt).first()
    payload = data.model_dump()
    if existing:
        for key, value in payload.items():
            setattr(existing, key, value)
        session.add(existing)
        session.commit()
        session.refresh(existing)
        return existing
    habit = HabitLog(**payload)
    session.add(habit)
    session.commit()
    session.refresh(habit)
    return habit
