from datetime import datetime as DateTime
from enum import StrEnum
from typing import Optional

from sqlmodel import Field, Relationship, SQLModel


class ActivitySource(StrEnum):
    STRAVA = "strava"
    FIT = "fit"
    MANUAL = "manual"


class Activity(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    discipline_id: int | None = Field(default=None, foreign_key="discipline.id", index=True)
    planned_session_id: int | None = Field(default=None, foreign_key="plannedsession.id")
    source: ActivitySource = Field(default=ActivitySource.MANUAL)
    source_external_id: str | None = None
    start_time: DateTime = Field(default_factory=DateTime.utcnow)
    duration_sec: int
    distance_m: float | None = None
    avg_hr: int | None = None
    max_hr: int | None = None
    avg_pace_sec_per_km: float | None = None
    tss: float | None = None
    splits: str | None = None  # JSON string
    rpe: int | None = None
    notes: str | None = None
    exercises: str | None = None  # JSON string: [{name, sets, reps, weight_kg}]

    discipline: Optional["Discipline"] = Relationship(back_populates="activities")
