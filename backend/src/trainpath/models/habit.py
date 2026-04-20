from datetime import date as Date
from typing import Optional

from sqlmodel import Field, SQLModel


class HabitLog(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    log_date: Date = Field(index=True, unique=True)
    smoke_free: Optional[bool] = None
    sleep_hours: Optional[float] = None
    weight_kg: Optional[float] = None
    mood: Optional[int] = Field(default=None, ge=1, le=5)
    soreness: Optional[int] = Field(default=None, ge=1, le=5)
    notes: Optional[str] = None
