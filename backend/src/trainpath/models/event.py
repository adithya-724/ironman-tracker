from datetime import date as Date
from datetime import datetime as DateTime
from enum import StrEnum

from sqlmodel import Field, Relationship, SQLModel


class EventType(StrEnum):
    TRIATHLON = "triathlon"
    RUN = "run"
    HYROX = "hyrox"
    MTB = "mtb"
    CUSTOM = "custom"


class DisciplineUnit(StrEnum):
    DISTANCE_M = "distance_m"
    TIME_S = "time_s"
    REPS = "reps"
    WEIGHT_KG = "weight_kg"


class Event(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    event_type: EventType = Field(default=EventType.TRIATHLON)
    event_date: Date
    location: str | None = None
    notes: str = Field(default="")
    created_at: DateTime = Field(default_factory=DateTime.utcnow)

    disciplines: list["Discipline"] = Relationship(back_populates="event")
    plans: list["Plan"] = Relationship(back_populates="event")


class Discipline(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    event_id: int = Field(foreign_key="event.id", index=True)
    name: str
    unit: DisciplineUnit = Field(default=DisciplineUnit.DISTANCE_M)
    race_target_value: float = Field(default=0)
    race_target_time_sec: int | None = None
    order: int = Field(default=0)
    color_hex: str = Field(default="#00d4ff")
    is_priority: bool = Field(default=False)

    event: Event | None = Relationship(back_populates="disciplines")
    sessions: list["PlannedSession"] = Relationship(back_populates="discipline")
    activities: list["Activity"] = Relationship(back_populates="discipline")


class FitnessBaseline(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    discipline_id: int = Field(foreign_key="discipline.id", index=True)
    current_capability_text: str
    current_metric_value: float | None = None
    assessment_date: Date
