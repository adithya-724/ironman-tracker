from datetime import date as Date
from datetime import datetime as DateTime
from enum import Enum
from typing import List, Optional

from sqlmodel import Field, Relationship, SQLModel


class GenerationSource(str, Enum):
    LLM = "llm"
    TEMPLATE = "template"
    MANUAL = "manual"


class Plan(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    event_id: int = Field(foreign_key="event.id", index=True)
    version: int = Field(default=1)
    generated_at: DateTime = Field(default_factory=DateTime.utcnow)
    generation_source: GenerationSource = Field(default=GenerationSource.TEMPLATE)
    llm_model: Optional[str] = None
    user_constraints: str = Field(default="{}")  # JSON string
    raw_llm_response: Optional[str] = None  # JSON string
    is_active: bool = Field(default=True)

    event: Optional["Event"] = Relationship(back_populates="plans")
    phases: List["Phase"] = Relationship(back_populates="plan")
    weeks: List["Week"] = Relationship(back_populates="plan")
    sessions: List["PlannedSession"] = Relationship(back_populates="plan")


class Phase(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    plan_id: int = Field(foreign_key="plan.id", index=True)
    name: str
    order: int = Field(default=0)
    start_week: int
    end_week: int
    focus: str = Field(default="")
    target_volume_hours: float = Field(default=0)

    plan: Optional[Plan] = Relationship(back_populates="phases")


class Week(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    plan_id: int = Field(foreign_key="plan.id", index=True)
    phase_id: Optional[int] = Field(default=None, foreign_key="phase.id")
    week_number: int
    start_date: Date
    is_recovery: bool = Field(default=False)
    target_volume_hours: float = Field(default=0)
    notes: Optional[str] = None

    plan: Optional[Plan] = Relationship(back_populates="weeks")
    sessions: List["PlannedSession"] = Relationship(back_populates="week")


class PlannedSession(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    week_id: int = Field(foreign_key="week.id", index=True)
    plan_id: int = Field(foreign_key="plan.id", index=True)
    scheduled_date: Date = Field(index=True)
    discipline_id: Optional[int] = Field(default=None, foreign_key="discipline.id")
    session_type: str = Field(default="")
    title: str
    description: str = Field(default="")
    target_duration_sec: Optional[int] = None
    target_distance_m: Optional[float] = None
    target_rpe: Optional[int] = None
    is_skipped: bool = Field(default=False)
    rescheduled_from_id: Optional[int] = None

    week: Optional[Week] = Relationship(back_populates="sessions")
    plan: Optional[Plan] = Relationship(back_populates="sessions")
    discipline: Optional["Discipline"] = Relationship(back_populates="sessions")
