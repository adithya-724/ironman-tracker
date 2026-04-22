from datetime import datetime as DateTime
from enum import Enum
from typing import Optional

from sqlmodel import Field, Relationship, SQLModel


class ActivitySource(str, Enum):
    STRAVA = "strava"
    FIT = "fit"
    MANUAL = "manual"


class Activity(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    discipline_id: Optional[int] = Field(default=None, foreign_key="discipline.id", index=True)
    planned_session_id: Optional[int] = Field(default=None, foreign_key="plannedsession.id")
    source: ActivitySource = Field(default=ActivitySource.MANUAL)
    source_external_id: Optional[str] = None
    start_time: DateTime = Field(default_factory=DateTime.utcnow)
    duration_sec: int
    distance_m: Optional[float] = None
    avg_hr: Optional[int] = None
    max_hr: Optional[int] = None
    avg_pace_sec_per_km: Optional[float] = None
    tss: Optional[float] = None
    splits: Optional[str] = None  # JSON string
    rpe: Optional[int] = None
    notes: Optional[str] = None
    exercises: Optional[str] = None  # JSON string: [{name, sets, reps, weight_kg}]

    discipline: Optional["Discipline"] = Relationship(back_populates="activities")
