"""Planned session endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from trainpath.db import get_session
from trainpath.models import PlannedSession

router = APIRouter(tags=["sessions"])


@router.get("/sessions/{session_id}")
def get_session_by_id(session_id: int, session: Session = Depends(get_session)) -> PlannedSession:
    db_session = session.get(PlannedSession, session_id)
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found")
    return db_session


@router.get("/sessions")
def list_sessions(
    from_date: str | None = None,
    to_date: str | None = None,
    session: Session = Depends(get_session),
) -> list[PlannedSession]:
    stmt = select(PlannedSession)
    if from_date:
        stmt = stmt.where(PlannedSession.scheduled_date >= from_date)
    if to_date:
        stmt = stmt.where(PlannedSession.scheduled_date <= to_date)
    stmt = stmt.order_by(PlannedSession.scheduled_date)
    return list(session.exec(stmt))


@router.patch("/sessions/{session_id}")
def update_session(
    session_id: int,
    patch: PlannedSession,
    session: Session = Depends(get_session),
) -> PlannedSession:
    db_session = session.get(PlannedSession, session_id)
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found")
    for key, value in patch.model_dump(exclude_unset=True).items():
        setattr(db_session, key, value)
    session.add(db_session)
    session.commit()
    session.refresh(db_session)
    return db_session
