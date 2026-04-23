"""Shared pytest fixtures."""

from collections.abc import Iterator
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from trainpath.db.session import get_session
from trainpath.main import create_app
from trainpath.models import Discipline, DisciplineUnit, Event, EventType


@pytest.fixture
def db() -> Iterator[Session]:
    """Create a fresh in-memory SQLite DB for each test."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()


@pytest.fixture
def client(db: Session) -> Iterator[TestClient]:
    """FastAPI test client with DB overridden to the test session."""
    app = create_app()

    def _override_get_session():
        yield db

    app.dependency_overrides[get_session] = _override_get_session
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def sample_event(db: Session) -> Event:
    """A sample event in the future."""
    event = Event(
        name="Test 70.3",
        event_type=EventType.TRIATHLON,
        event_date=date.today() + timedelta(weeks=20),
        location="Testville",
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@pytest.fixture
def sample_disciplines(db: Session, sample_event: Event) -> list[Discipline]:
    """Sample swim, bike, run disciplines for the test event."""
    disciplines = [
        Discipline(
            event_id=sample_event.id,
            name="Swim",
            unit=DisciplineUnit.DISTANCE_M,
            race_target_value=1900,
            color_hex="#00d4ff",
            is_priority=False,
        ),
        Discipline(
            event_id=sample_event.id,
            name="Bike",
            unit=DisciplineUnit.DISTANCE_M,
            race_target_value=90000,
            color_hex="#ffb020",
            is_priority=True,
        ),
        Discipline(
            event_id=sample_event.id,
            name="Run",
            unit=DisciplineUnit.DISTANCE_M,
            race_target_value=21000,
            color_hex="#ff6b5a",
            is_priority=False,
        ),
    ]
    for d in disciplines:
        db.add(d)
    db.commit()
    for d in disciplines:
        db.refresh(d)
    return disciplines
