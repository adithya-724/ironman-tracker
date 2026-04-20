"""Hard reset endpoint — deletes all user data."""

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlmodel import Session

from trainpath.db import get_session

router = APIRouter(tags=["reset"])


@router.post("/reset")
def reset_all_data(session: Session = Depends(get_session)) -> dict:
    """Delete all user-generated data. Keeps the database schema intact."""
    # Order matters: delete children before parents
    tables = [
        "activity",
        "habitlog",
        "plannedsession",
        "week",
        "phase",
        "plan",
        "fitnessbaseline",
        "discipline",
        "event",
    ]
    for table in tables:
        session.exec(text(f"DELETE FROM {table}"))
    session.commit()
    return {"deleted": True}
