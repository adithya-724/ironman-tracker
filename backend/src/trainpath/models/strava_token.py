from __future__ import annotations

from datetime import datetime

from sqlmodel import Field, SQLModel


class StravaToken(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    athlete_id: int = Field(index=True)
    access_token: str
    refresh_token: str
    expires_at: int  # Unix timestamp
    scope: str = Field(default="read,activity:read")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
