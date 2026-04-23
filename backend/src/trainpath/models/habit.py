from datetime import date as Date

from sqlmodel import Field, SQLModel


class HabitLog(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    log_date: Date = Field(index=True, unique=True)
    smoke_free: bool | None = None
    sleep_hours: float | None = None
    weight_kg: float | None = None
    mood: int | None = Field(default=None, ge=1, le=5)
    soreness: int | None = Field(default=None, ge=1, le=5)
    notes: str | None = None
