from datetime import date as Date
from datetime import datetime as DateTime
from enum import Enum
from typing import List, Optional

from sqlmodel import Field, Relationship, SQLModel


class EventType(str, Enum):
    TRIATHLON = "triathlon"
    RUN = "run"
    HYROX = "hyrox"
    MTB = "mtb"
    CUSTOM = "custom"


class DisciplineUnit(str, Enum):
    DISTANCE_M = "distance_m"
    TIME_S = "time_s"
    REPS = "reps"
    WEIGHT_KG = "weight_kg"


class Event(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    event_type: EventType = Field(default=EventType.TRIATHLON)
    event_date: Date
    location: Optional[str] = None
    notes: str = Field(default="")
    created_at: DateTime = Field(default_factory=DateTime.utcnow)

    disciplines: List["Discipline"] = Relationship(back_populates="event")
    plans: List["Plan"] = Relationship(back_populates="event")


class Discipline(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    event_id: int = Field(foreign_key="event.id", index=True)
    name: str
    unit: DisciplineUnit = Field(default=DisciplineUnit.DISTANCE_M)
    race_target_value: float = Field(default=0)
    race_target_time_sec: Optional[int] = None
    order: int = Field(default=0)
    color_hex: str = Field(default="#00d4ff")
    is_priority: bool = Field(default=False)

    event: Optional[Event] = Relationship(back_populates="disciplines")
    sessions: List["PlannedSession"] = Relationship(back_populates="discipline")
    activities: List["Activity"] = Relationship(back_populates="discipline")


class FitnessBaseline(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    discipline_id: int = Field(foreign_key="discipline.id", index=True)
    current_capability_text: str
    current_metric_value: Optional[float] = None
    assessment_date: Date
