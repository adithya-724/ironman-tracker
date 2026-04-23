"""Tests that verify plan generation_source is set correctly."""

from datetime import date, timedelta
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from trainpath.models import Discipline, DisciplineUnit, Event, EventType, GenerationSource, Plan
from trainpath.services.llm_client import LLMProviderError
from trainpath.services.plan_generator import generate_plan


def test_template_plan_has_correct_source(db: Session, sample_event: Event, sample_disciplines: list[Discipline]):
    """Template-based plans must be marked generation_source=TEMPLATE."""
    plan = generate_plan(
        session=db,
        event=sample_event,
        disciplines=sample_disciplines,
        constraints={},
    )
    assert plan.generation_source == GenerationSource.TEMPLATE
    assert plan.llm_model is None


def test_llm_plan_has_correct_source_when_llm_succeeds(
    db: Session, sample_event: Event, sample_disciplines: list[Discipline]
):
    """When LLM succeeds, the plan must be marked generation_source=LLM."""
    fake_llm_data = {
        "phases": [
            {"name": "Foundation", "start_week": 1, "end_week": 2, "focus": "Base"}
        ],
        "weeks": [
            {
                "week_number": 1,
                "phase_name": "Foundation",
                "is_recovery": False,
                "sessions": [
                    {
                        "day_offset": 0,
                        "title": "Easy Run",
                        "session_type": "z2_run",
                        "duration_min": 30,
                        "description": "Easy",
                        "discipline_name": "Run",
                    }
                ],
            }
        ],
    }

    from trainpath.services.llm_plan_parser import create_plan_from_llm_json

    plan = create_plan_from_llm_json(
        session=db,
        event=sample_event,
        disciplines=sample_disciplines,
        llm_data=fake_llm_data,
        raw_response='{"phases":[]}',
        provider="openai",
    )
    assert plan.generation_source == GenerationSource.LLM
    assert plan.llm_model == "openai"


def test_generate_endpoint_falls_back_to_template_on_llm_failure(
    client: TestClient, sample_event: Event, sample_disciplines: list[Discipline]
):
    """If the LLM call raises, the endpoint must fall back to template."""
    with patch(
        "trainpath.api.v1.plans.generate_plan_with_llm"
    ) as mock_llm:
        mock_llm.side_effect = LLMProviderError(401, "Invalid API key")

        resp = client.post("/api/v1/plans/generate", json={
            "event_id": sample_event.id,
            "constraints": {},
        })

    assert resp.status_code == 200
    data = resp.json()
    assert data["generation_source"] == GenerationSource.TEMPLATE.value


def test_generate_endpoint_uses_llm_when_configured(
    client: TestClient, sample_event: Event, sample_disciplines: list[Discipline]
):
    """When LLM config is present and the call succeeds, source must be LLM."""
    fake_llm_data = {
        "phases": [
            {"name": "Foundation", "start_week": 1, "end_week": 2, "focus": "Base"}
        ],
        "weeks": [
            {
                "week_number": 1,
                "phase_name": "Foundation",
                "is_recovery": False,
                "sessions": [
                    {
                        "day_offset": 0,
                        "title": "Easy Run",
                        "session_type": "z2_run",
                        "duration_min": 30,
                        "description": "Easy",
                        "discipline_name": "Run",
                    }
                ],
            }
        ],
    }

    with patch("trainpath.api.v1.plans.get_settings") as mock_settings:
        mock_settings.return_value.llm_api_key = "fake-key"
        mock_settings.return_value.llm_base_url = None
        mock_settings.return_value.llm_provider = "openai"
        mock_settings.return_value.llm_plan_model = None

        with patch(
            "trainpath.api.v1.plans.generate_plan_with_llm"
        ) as mock_llm:
            mock_llm.return_value = (fake_llm_data, '{"phases":[]}')

            resp = client.post("/api/v1/plans/generate", json={
                "event_id": sample_event.id,
                "constraints": {},
            })

    assert resp.status_code == 200
    data = resp.json()
    assert data["generation_source"] == GenerationSource.LLM.value


def test_env_key_with_leading_space_is_detected(monkeypatch):
    """A key with a leading space in .env should be flagged."""
    monkeypatch.setenv("TRAINPATH_LLM_API_KEY", " sk-fake-key")

    from trainpath.config import get_settings
    get_settings.cache_clear()

    cfg = get_settings()
    assert cfg.llm_api_key.startswith(" "), "Leading space should be preserved by pydantic-settings"
    get_settings.cache_clear()
