"""Pydantic schema for LLM-generated training plans.

Used both to validate LLM output and (with OpenAI) to enforce structured outputs
via JSON Schema mode.
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

SessionType = Literal[
    "z2_run",
    "intervals_run",
    "tempo_run",
    "long_run",
    "z2_bike",
    "tempo_bike",
    "technique_swim",
    "intervals_swim",
    "gym",
    "brick",
    "rest",
]


class PlanSession(BaseModel):
    model_config = ConfigDict(extra="forbid")

    day_offset: int = Field(..., ge=0, le=6, description="0=Mon ... 6=Sun")
    title: str
    session_type: SessionType
    duration_min: int = Field(..., ge=0)
    description: str = ""
    discipline_name: str | None = None


class PlanWeek(BaseModel):
    model_config = ConfigDict(extra="forbid")

    week_number: int = Field(..., ge=1)
    phase_name: str
    is_recovery: bool = False
    sessions: list[PlanSession]


class PlanPhase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str
    start_week: int = Field(..., ge=1)
    end_week: int = Field(..., ge=1)
    focus: str = ""


class PlanSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    phases: list[PlanPhase]
    weeks: list[PlanWeek]
