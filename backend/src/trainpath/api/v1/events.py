"""Event and discipline endpoints."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from trainpath.db import get_session
from trainpath.models import Discipline, Event, EventType

router = APIRouter(tags=["events"])


class EventCreate(BaseModel):
    name: str
    event_type: str = "triathlon"
    event_date: date
    location: str | None = None
    notes: str | None = None


@router.get("/events/current")
def get_current_event(session: Session = Depends(get_session)) -> Event | None:
    stmt = select(Event).order_by(Event.created_at.desc()).limit(1)
    return session.exec(stmt).first()


@router.post("/events")
def create_event(data: EventCreate, session: Session = Depends(get_session)) -> Event:
    event = Event(
        name=data.name,
        event_type=data.event_type,
        event_date=data.event_date,
        location=data.location,
        notes=data.notes or "",
    )
    session.add(event)
    session.commit()
    session.refresh(event)
    return event


@router.patch("/events/{event_id}")
def update_event(event_id: int, patch: Event, session: Session = Depends(get_session)) -> Event:
    db_event = session.get(Event, event_id)
    if not db_event:
        raise HTTPException(status_code=404, detail="Event not found")
    for key, value in patch.model_dump(exclude_unset=True).items():
        setattr(db_event, key, value)
    session.add(db_event)
    session.commit()
    session.refresh(db_event)
    return db_event


@router.post("/events/{event_id}/disciplines")
def create_discipline(
    event_id: int, disc: Discipline, session: Session = Depends(get_session)
) -> Discipline:
    disc.event_id = event_id
    session.add(disc)
    session.commit()
    session.refresh(disc)
    return disc


@router.get("/events/{event_id}/disciplines")
def list_disciplines(event_id: int, session: Session = Depends(get_session)) -> list[Discipline]:
    stmt = select(Discipline).where(Discipline.event_id == event_id)
    return list(session.exec(stmt))
