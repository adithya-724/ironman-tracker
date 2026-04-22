from datetime import datetime as DateTime
from typing import Optional

from sqlmodel import Field, SQLModel


class CoachMessage(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    event_id: int = Field(foreign_key="event.id", index=True)
    role: str  # "user" or "coach"
    content: str
    created_at: DateTime = Field(default_factory=DateTime.utcnow)


class CoachMemory(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    event_id: int = Field(foreign_key="event.id", index=True, unique=True)
    content: str = Field(default="")
    updated_at: DateTime = Field(default_factory=DateTime.utcnow)
