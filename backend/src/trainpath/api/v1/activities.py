"""Activity (logged workout) endpoints."""

from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from trainpath.db import get_session
from trainpath.models import Activity

router = APIRouter(tags=["activities"])


@router.get("/activities/unassigned")
def list_unassigned_activities(session: Session = Depends(get_session)) -> list[Activity]:
    stmt = select(Activity).where(Activity.planned_session_id == None).order_by(Activity.start_time.desc())
    return list(session.exec(stmt))


@router.get("/activities")
def list_activities(
    from_date: str | None = None,
    to_date: str | None = None,
    discipline_id: int | None = None,
    session: Session = Depends(get_session),
) -> list[Activity]:
    stmt = select(Activity)
    if from_date:
        stmt = stmt.where(Activity.start_time >= from_date)
    if to_date:
        stmt = stmt.where(Activity.start_time <= to_date)
    if discipline_id:
        stmt = stmt.where(Activity.discipline_id == discipline_id)
    stmt = stmt.order_by(Activity.start_time.desc())
    return list(session.exec(stmt))


@router.post("/activities")
def create_activity(activity: Activity, session: Session = Depends(get_session)) -> Activity:
    session.add(activity)
    session.commit()
    session.refresh(activity)
    return activity
