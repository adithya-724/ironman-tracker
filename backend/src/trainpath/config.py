"""Centralised configuration. Read once at import time.

Environment variables override defaults. An `.env` file in the backend
directory is loaded automatically via pydantic-settings.
"""

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_DATA_DIR = Path.home() / ".trainpath"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="TRAINPATH_",
        extra="ignore",
    )

    environment: str = Field(default="development")
    data_dir: Path = Field(default=DEFAULT_DATA_DIR)
    database_url: str | None = Field(default=None)
    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:5173"]
    )
    strava_client_id: str | None = Field(default=None)
    strava_client_secret: str | None = Field(default=None)
    frontend_url: str = Field(default="http://localhost:5173")

    @property
    def resolved_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        self.data_dir.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{self.data_dir / 'app.db'}"


@lru_cache
def get_settings() -> Settings:
    return Settings()
