"""SQLModel engine and session factory.

Enables SQLite WAL mode for concurrent reads during writes.
"""

from collections.abc import Generator

from sqlalchemy.engine import Engine
from sqlalchemy.event import listens_for
from sqlmodel import Session, create_engine

from trainpath.config import get_settings


def _create_engine() -> Engine:
    settings = get_settings()
    return create_engine(
        settings.resolved_database_url,
        echo=settings.environment == "development",
        connect_args={"check_same_thread": False}
        if settings.resolved_database_url.startswith("sqlite")
        else {},
    )


engine: Engine = _create_engine()


@listens_for(engine, "connect")
def _enable_sqlite_wal(dbapi_conn, _):
    if engine.dialect.name == "sqlite":
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def get_session() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session
