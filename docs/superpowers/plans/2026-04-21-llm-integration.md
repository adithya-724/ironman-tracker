# LLM Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix three plan-generation bugs and implement a real LLM-backed AI coach with OpenClaw-style persistent memory.

**Architecture:** `call_llm` is the single LLM dispatch function used by both plan generation and the coach. The coach assembles context from `SOUL.md` (static file) + `CoachMemory` (DB text) + live DB snapshot (plan, activities, habits) + conversation history, then stores messages and optionally updates memory after each turn.

**Tech Stack:** FastAPI, SQLModel, SQLite (Alembic migrations), httpx, React + TanStack Query, TypeScript

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `backend/src/trainpath/services/llm_client.py` | Modify | Fix bugs; add `base_url` to `call_llm`; return `tuple[dict, str]` from `generate_plan_with_llm` |
| `backend/src/trainpath/api/v1/plans.py` | Modify | Update caller; unpack tuple; pass `base_url` |
| `backend/src/trainpath/models/coach.py` | Create | `CoachMessage` and `CoachMemory` SQLModel tables |
| `backend/src/trainpath/models/__init__.py` | Modify | Export new models |
| `backend/src/trainpath/services/coach_context.py` | Create | Build system prompt + context string from DB data |
| `backend/src/trainpath/api/v1/coach.py` | Create | `POST /coach/chat` and `GET /coach/messages` endpoints |
| `backend/src/trainpath/api/v1/router.py` | Modify | Register coach router |
| `backend/src/trainpath/migrations/versions/a1b2c3d4e5f6_add_coach_tables.py` | Create | Alembic migration for `coachmessage` + `coachmemory` tables |
| `backend/data/coach_soul.md` | Create | Static coach persona file |
| `backend/tests/services/test_llm_client.py` | Create | Unit tests for `call_llm` bug fixes |
| `backend/tests/api/test_coach.py` | Create | Integration tests for coach endpoints |
| `frontend/src/api/schema.ts` | Modify | Add `CoachMessage`, `CoachChatRequest`, `CoachChatResponse`; add `base_url` to `PlanGenerateRequest` |
| `frontend/src/api/client.ts` | Modify | Add `coachChat`, `getCoachMessages`; fix `base_url` mapping |
| `frontend/src/pages/AICoach.tsx` | Modify | Wire to real API; handle no-event / no-key states |
| `frontend/src/pages/wizard/Step5LLMKey.tsx` | Modify | Store `base_url` separately in localStorage for custom provider |
| `frontend/src/pages/Settings.tsx` | Modify | Pass `base_url` on regenerate |

---

## Task 1: Fix `llm_client.py` — custom provider, model default, tuple return

**Files:**
- Modify: `backend/src/trainpath/services/llm_client.py`
- Create: `backend/tests/services/__init__.py`
- Create: `backend/tests/services/test_llm_client.py`

- [ ] **Step 1: Create the test file**

```python
# backend/tests/services/__init__.py
# (empty)
```

```python
# backend/tests/services/test_llm_client.py
"""Unit tests for llm_client bug fixes."""

from unittest.mock import MagicMock, patch

import pytest


def _mock_anthropic_response(text: str) -> MagicMock:
    mock_resp = MagicMock()
    mock_resp.raise_for_status = MagicMock()
    mock_resp.json.return_value = {"content": [{"text": text}]}
    return mock_resp


def _mock_openai_response(text: str) -> MagicMock:
    mock_resp = MagicMock()
    mock_resp.raise_for_status = MagicMock()
    mock_resp.json.return_value = {"choices": [{"message": {"content": text}}]}
    return mock_resp


def test_call_llm_anthropic_routes_correctly():
    from trainpath.services.llm_client import call_llm

    with patch("trainpath.services.llm_client.httpx.post") as mock_post:
        mock_post.return_value = _mock_anthropic_response("hello")
        result = call_llm(
            provider="anthropic",
            api_key="sk-ant-test",
            model="claude-3-5-sonnet-20241022",
            system="You are a coach.",
            messages=[{"role": "user", "content": "hi"}],
        )
    assert result == "hello"
    call_url = mock_post.call_args[0][0]
    assert "anthropic" in call_url


def test_call_llm_openai_routes_correctly():
    from trainpath.services.llm_client import call_llm

    with patch("trainpath.services.llm_client.httpx.post") as mock_post:
        mock_post.return_value = _mock_openai_response("hello openai")
        result = call_llm(
            provider="openai",
            api_key="sk-test",
            model="gpt-4o",
            system="You are a coach.",
            messages=[{"role": "user", "content": "hi"}],
        )
    assert result == "hello openai"
    call_url = mock_post.call_args[0][0]
    assert "openai" in call_url


def test_call_llm_custom_uses_base_url():
    from trainpath.services.llm_client import call_llm

    with patch("trainpath.services.llm_client.httpx.post") as mock_post:
        mock_post.return_value = _mock_openai_response("hello local")
        result = call_llm(
            provider="custom",
            api_key="",
            model="llama3",
            system="You are a coach.",
            messages=[{"role": "user", "content": "hi"}],
            base_url="http://localhost:11434/v1/chat/completions",
        )
    assert result == "hello local"
    call_url = mock_post.call_args[0][0]
    assert call_url == "http://localhost:11434/v1/chat/completions"


def test_generate_plan_returns_tuple():
    from datetime import date, timedelta
    from unittest.mock import MagicMock

    from trainpath.services.llm_client import generate_plan_with_llm

    plan_json = '{"phases": [], "weeks": []}'

    mock_event = MagicMock()
    mock_event.name = "Test Race"
    mock_event.event_type = "triathlon"
    mock_event.event_date = date.today() + timedelta(weeks=20)

    mock_disc = MagicMock()
    mock_disc.name = "Run"
    mock_disc.race_target_value = 10000
    mock_disc.unit = "distance_m"

    with patch("trainpath.services.llm_client.call_llm", return_value=plan_json):
        result = generate_plan_with_llm(
            provider="anthropic",
            api_key="sk-ant-test",
            model=None,
            event=mock_event,
            disciplines=[mock_disc],
            constraints=None,
        )

    assert isinstance(result, tuple)
    parsed, raw = result
    assert isinstance(parsed, dict)
    assert raw == plan_json
    assert "_raw" not in parsed
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd backend
.venv/Scripts/python -m pytest tests/services/test_llm_client.py -v 2>&1 | head -40
```

Expected: 4 failures (ImportError or wrong behaviour)

- [ ] **Step 3: Apply the three bug fixes to `llm_client.py`**

Replace the entire file with the fixed version:

```python
"""LLM client for plan generation and coaching.

Supports Anthropic, OpenAI, OpenRouter, and custom OpenAI-compatible endpoints.
"""

import json
from typing import Any

import httpx

from trainpath.models import Discipline, Event

# Default models per purpose
DEFAULT_MODELS: dict[str, dict[str, str]] = {
    "plan": {
        "anthropic": "claude-3-5-sonnet-20241022",
        "openai": "gpt-4o",
        "openrouter": "anthropic/claude-3.5-sonnet",
    },
    "coach": {
        "anthropic": "claude-haiku-4-5-20251001",
        "openai": "gpt-4o-mini",
        "openrouter": "openai/gpt-4o-mini",
    },
}

BASE_URLS: dict[str, str] = {
    "anthropic": "https://api.anthropic.com/v1/messages",
    "openai": "https://api.openai.com/v1/chat/completions",
    "openrouter": "https://openrouter.ai/api/v1/chat/completions",
}


PLAN_SYSTEM_PROMPT = """You are an expert triathlon and endurance sport coach. You create personalized, periodized training plans.

Your response MUST be a single valid JSON object with this exact structure:

{
  "phases": [
    {
      "name": "Foundation",
      "start_week": 1,
      "end_week": 6,
      "focus": "Short description of phase goals"
    }
  ],
  "weeks": [
    {
      "week_number": 1,
      "phase_name": "Foundation",
      "is_recovery": false,
      "sessions": [
        {
          "day_offset": 0,
          "title": "Session title",
          "session_type": "z2_run|intervals_run|tempo_run|long_run|z2_bike|tempo_bike|technique_swim|intervals_swim|gym|brick|rest",
          "duration_min": 45,
          "description": "Coaching instructions",
          "discipline_name": "Run|Bike|Swim|Gym"
        }
      ]
    }
  ]
}

Rules:
- day_offset is 0-6 representing Mon-Sun within each week
- Include exactly 7 day slots per week (use rest sessions or omit discipline_name for rest days)
- Progress volume and intensity logically across weeks
- Include recovery weeks every 3-4 weeks
- Taper volume in the final 2-3 weeks before the race
- Match session disciplines to the athlete's declared disciplines only
- Brick sessions can omit discipline_name or use the primary discipline
"""


def _build_plan_user_prompt(
    event: Event,
    disciplines: list[Discipline],
    constraints: dict[str, Any],
    weeks_available: int,
) -> str:
    disc_lines = []
    for d in disciplines:
        target = d.race_target_value
        unit = d.unit
        if unit == "distance_m":
            target_str = f"{target / 1000:.1f}km" if target >= 1000 else f"{target}m"
        elif unit == "time_s":
            target_str = f"{target / 60:.0f}min"
        else:
            target_str = f"{target} {unit}"
        disc_lines.append(f"- {d.name}: race target {target_str}")

    constraints_str = ""
    if constraints:
        constraints_str = "\nUser constraints:\n" + json.dumps(constraints, indent=2)

    return f"""Create a personalized {weeks_available}-week training plan for the following athlete.

Event: {event.name}
Event type: {event.event_type}
Race date: {event.event_date}
Weeks until race: {weeks_available}

Disciplines:
{chr(10).join(disc_lines)}{constraints_str}

Generate the plan as JSON."""


def _call_anthropic(api_key: str, model: str, system: str, messages: list[dict[str, str]]) -> str:
    anthropic_messages = [m for m in messages if m["role"] != "system"]
    resp = httpx.post(
        BASE_URLS["anthropic"],
        headers={
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        },
        json={
            "model": model,
            "max_tokens": 4096,
            "system": system,
            "messages": anthropic_messages,
        },
        timeout=120,
    )
    resp.raise_for_status()
    data = resp.json()
    return data["content"][0]["text"]


def _call_openai_compatible(url: str, api_key: str, model: str, system: str, messages: list[dict[str, str]]) -> str:
    headers = {
        "authorization": f"Bearer {api_key}",
        "content-type": "application/json",
    }
    if "openrouter" in url:
        headers["http-referer"] = "http://localhost:5173"
        headers["x-title"] = "Trainpath"

    full_messages = [{"role": "system", "content": system}]
    full_messages.extend([m for m in messages if m["role"] != "system"])

    resp = httpx.post(
        url,
        headers=headers,
        json={
            "model": model,
            "messages": full_messages,
            "temperature": 0.4,
            "max_tokens": 4096,
        },
        timeout=120,
    )
    resp.raise_for_status()
    data = resp.json()
    return data["choices"][0]["message"]["content"]


def call_llm(
    provider: str,
    api_key: str,
    model: str,
    system: str,
    messages: list[dict[str, str]],
    base_url: str | None = None,
) -> str:
    """Generic LLM call for chat or plan generation."""
    if provider == "anthropic":
        return _call_anthropic(api_key, model, system, messages)
    elif provider == "custom":
        url = base_url or ""
        return _call_openai_compatible(url, api_key, model, system, messages)
    else:
        url = BASE_URLS.get(provider, BASE_URLS["openai"])
        return _call_openai_compatible(url, api_key, model, system, messages)


def generate_plan_with_llm(
    provider: str,
    api_key: str,
    event: Event,
    disciplines: list[Discipline],
    constraints: dict[str, Any] | None,
    model: str | None = None,
    base_url: str | None = None,
) -> tuple[dict[str, Any], str]:
    """Call the configured LLM and return (parsed_plan_dict, raw_response_string)."""
    from datetime import date
    weeks_available = max(4, (event.event_date - date.today()).days // 7)

    user_prompt = _build_plan_user_prompt(event, disciplines, constraints or {}, weeks_available)
    resolved_model = model or DEFAULT_MODELS["plan"].get(provider, "gpt-4o")

    raw = call_llm(
        provider=provider,
        api_key=api_key,
        model=resolved_model,
        system=PLAN_SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_prompt}],
        base_url=base_url,
    )

    text = raw.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    text = text.strip()

    return json.loads(text), raw
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
cd backend
.venv/Scripts/python -m pytest tests/services/test_llm_client.py -v
```

Expected: 4 tests PASS

- [ ] **Step 5: Commit**

```bash
git add backend/src/trainpath/services/llm_client.py backend/tests/services/
git commit -m "fix: llm_client custom provider url, model default, and tuple return"
```

---

## Task 2: Fix `plans.py` — update caller + add `base_url` to request schema

**Files:**
- Modify: `backend/src/trainpath/api/v1/plans.py`

- [ ] **Step 1: Update `plans.py` to unpack tuple and pass `base_url`**

Replace the `PlanGenerateRequest` class and the LLM call block in `plans.py`:

```python
# backend/src/trainpath/api/v1/plans.py
"""Plan generation and retrieval endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from trainpath.db import get_session
from trainpath.models import Plan, Week, PlannedSession
from trainpath.services.llm_client import generate_plan_with_llm
from trainpath.services.llm_plan_parser import create_plan_from_llm_json
from trainpath.services.plan_generator import generate_plan

router = APIRouter(tags=["plans"])


class PlanGenerateRequest(BaseModel):
    event_id: int
    constraints: dict | None = None
    provider: str | None = None
    api_key: str | None = None
    base_url: str | None = None


@router.get("/plans/active")
def get_active_plan(session: Session = Depends(get_session)) -> Plan | None:
    stmt = select(Plan).where(Plan.is_active == True).order_by(Plan.generated_at.desc()).limit(1)
    return session.exec(stmt).first()


@router.post("/plans/generate")
def generate_plan_endpoint(
    data: PlanGenerateRequest,
    session: Session = Depends(get_session),
) -> Plan:
    from trainpath.models import Event, Discipline

    event = session.get(Event, data.event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    disciplines = list(session.exec(select(Discipline).where(Discipline.event_id == data.event_id)))
    if not disciplines:
        raise HTTPException(status_code=400, detail="No disciplines for event")

    # Deactivate existing plans
    for plan in session.exec(select(Plan).where(Plan.event_id == data.event_id)):
        plan.is_active = False
        session.add(plan)
    session.commit()

    # Try LLM if provider and key are provided
    if data.provider and data.api_key:
        try:
            llm_data, raw = generate_plan_with_llm(
                provider=data.provider,
                api_key=data.api_key,
                event=event,
                disciplines=disciplines,
                constraints=data.constraints,
                model=None,
                base_url=data.base_url,
            )
            return create_plan_from_llm_json(
                session=session,
                event=event,
                disciplines=disciplines,
                llm_data=llm_data,
                raw_response=raw,
                provider=data.provider,
            )
        except Exception:
            pass  # Fallback to template on any LLM failure

    return generate_plan(session=session, event=event, disciplines=disciplines)
```

- [ ] **Step 2: Run existing tests to verify nothing broken**

```bash
cd backend
.venv/Scripts/python -m pytest tests/ -v
```

Expected: all existing tests PASS

- [ ] **Step 3: Commit**

```bash
git add backend/src/trainpath/api/v1/plans.py
git commit -m "fix: update plans.py to unpack llm tuple and accept base_url"
```

---

## Task 3: Coach data models

**Files:**
- Create: `backend/src/trainpath/models/coach.py`
- Modify: `backend/src/trainpath/models/__init__.py`

- [ ] **Step 1: Create `coach.py`**

```python
# backend/src/trainpath/models/coach.py
from datetime import datetime as DateTime
from typing import Optional

from sqlmodel import Field, SQLModel


class CoachMessage(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    event_id: int = Field(index=True)
    role: str  # "user" or "coach"
    content: str
    created_at: DateTime = Field(default_factory=DateTime.utcnow)


class CoachMemory(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    event_id: int = Field(index=True, unique=True)
    content: str = Field(default="")
    updated_at: DateTime = Field(default_factory=DateTime.utcnow)
```

- [ ] **Step 2: Export from `__init__.py`**

```python
# backend/src/trainpath/models/__init__.py
from trainpath.models.event import Event, Discipline, FitnessBaseline, EventType, DisciplineUnit
from trainpath.models.plan import Plan, Phase, Week, PlannedSession, GenerationSource
from trainpath.models.activity import Activity, ActivitySource
from trainpath.models.habit import HabitLog
from trainpath.models.strava_token import StravaToken
from trainpath.models.coach import CoachMessage, CoachMemory

__all__ = [
    "Event",
    "Discipline",
    "FitnessBaseline",
    "EventType",
    "DisciplineUnit",
    "Plan",
    "Phase",
    "Week",
    "PlannedSession",
    "GenerationSource",
    "Activity",
    "ActivitySource",
    "HabitLog",
    "StravaToken",
    "CoachMessage",
    "CoachMemory",
]
```

- [ ] **Step 3: Verify import works**

```bash
cd backend
.venv/Scripts/python -c "from trainpath.models import CoachMessage, CoachMemory; print('OK')"
```

Expected: `OK`

- [ ] **Step 4: Commit**

```bash
git add backend/src/trainpath/models/coach.py backend/src/trainpath/models/__init__.py
git commit -m "feat: add CoachMessage and CoachMemory models"
```

---

## Task 4: Database migration for coach tables

**Files:**
- Create: `backend/src/trainpath/migrations/versions/a1b2c3d4e5f6_add_coach_tables.py`

- [ ] **Step 1: Create the migration file**

```python
# backend/src/trainpath/migrations/versions/a1b2c3d4e5f6_add_coach_tables.py
"""add_coach_tables

Revision ID: a1b2c3d4e5f6
Revises: 84bddbd4dccb
Create Date: 2026-04-21

"""
from alembic import op
import sqlalchemy as sa

revision = 'a1b2c3d4e5f6'
down_revision = '84bddbd4dccb'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'coachmessage',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_id', sa.Integer(), nullable=False),
        sa.Column('role', sa.String(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_coachmessage_event_id'), 'coachmessage', ['event_id'], unique=False)

    op.create_table(
        'coachmemory',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_id', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_coachmemory_event_id'), 'coachmemory', ['event_id'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_coachmemory_event_id'), table_name='coachmemory')
    op.drop_table('coachmemory')
    op.drop_index(op.f('ix_coachmessage_event_id'), table_name='coachmessage')
    op.drop_table('coachmessage')
```

- [ ] **Step 2: Run the migration**

```bash
cd backend
.venv/Scripts/python -m alembic upgrade head
```

Expected: `Running upgrade 84bddbd4dccb -> a1b2c3d4e5f6, add_coach_tables`

- [ ] **Step 3: Verify tables exist**

```bash
cd backend
.venv/Scripts/python -c "
from sqlmodel import Session
from trainpath.db.session import engine
from sqlalchemy import inspect
insp = inspect(engine)
print(insp.get_table_names())
"
```

Expected: output includes `'coachmessage'` and `'coachmemory'`

- [ ] **Step 4: Commit**

```bash
git add backend/src/trainpath/migrations/versions/a1b2c3d4e5f6_add_coach_tables.py
git commit -m "feat: migration for coachmessage and coachmemory tables"
```

---

## Task 5: SOUL.md + context assembly service

**Files:**
- Create: `backend/data/coach_soul.md`
- Create: `backend/src/trainpath/services/coach_context.py`

- [ ] **Step 1: Create `coach_soul.md`**

```markdown
<!-- backend/data/coach_soul.md -->
You are a direct, data-driven endurance sport coach with deep expertise in triathlon, running, cycling, and swimming periodisation.

Your style:
- Concise and specific — no motivational filler, no vague encouragement
- Always ground advice in the athlete's actual data (their plan, logged activities, sleep, mood)
- If you don't have data to answer, say so and ask for it
- Distinguish between what's in the training plan (prescribed) and what actually happened (logged)
- Treat fatigue, illness, and lifestyle metrics as training data, not excuses

You know the athlete well — refer to their memory and history naturally, as a coach who has worked with them over time.
```

- [ ] **Step 2: Create `coach_context.py`**

```python
# backend/src/trainpath/services/coach_context.py
"""Assemble LLM context for the AI coach from DB data and static files."""

from datetime import date, timedelta
from pathlib import Path
from typing import Any

from sqlmodel import Session, select

from trainpath.models import Activity, Discipline, HabitLog, Plan, PlannedSession, Week
from trainpath.models.coach import CoachMemory

_SOUL_PATH = Path(__file__).resolve().parent.parent.parent.parent / "data" / "coach_soul.md"
_MAX_HISTORY_TURNS = 20
_MAX_MEMORY_TOKENS_APPROX = 1500  # enforced by memory update prompt, not truncated here


def load_soul() -> str:
    if _SOUL_PATH.exists():
        return _SOUL_PATH.read_text(encoding="utf-8").strip()
    return "You are a helpful triathlon coach."


def load_memory(session: Session, event_id: int) -> str:
    mem = session.exec(
        select(CoachMemory).where(CoachMemory.event_id == event_id)
    ).first()
    return mem.content if mem else ""


def _athlete_snapshot(session: Session, event_id: int) -> str:
    from trainpath.models import Event
    event = session.get(Event, event_id)
    if not event:
        return ""

    today = date.today()
    weeks_until = max(0, (event.event_date - today).days // 7)

    lines = [
        f"Event: {event.name}, {event.event_type}, {event.event_date} ({weeks_until} weeks away)",
    ]

    # Current phase from active plan
    active_plan = session.exec(
        select(Plan)
        .where(Plan.event_id == event_id)
        .where(Plan.is_active == True)
        .order_by(Plan.generated_at.desc())
        .limit(1)
    ).first()

    if active_plan and active_plan.phases:
        current_phase = next(
            (p for p in active_plan.phases if p.start_week <= weeks_until <= p.end_week),
            active_plan.phases[0] if active_plan.phases else None,
        )
        if current_phase:
            lines.append(f"Current phase: {current_phase.name} — {current_phase.focus}")

    # Upcoming sessions (next 14 days)
    upcoming = session.exec(
        select(PlannedSession, Discipline)
        .join(Discipline, PlannedSession.discipline_id == Discipline.id, isouter=True)
        .where(PlannedSession.plan_id == active_plan.id if active_plan else False)
        .where(PlannedSession.scheduled_date >= today)
        .where(PlannedSession.scheduled_date <= today + timedelta(days=14))
        .order_by(PlannedSession.scheduled_date)
    ).all() if active_plan else []

    if upcoming:
        lines.append("\nUpcoming sessions (next 14 days):")
        for ps, disc in upcoming:
            dur = f"{ps.target_duration_sec // 60}min" if ps.target_duration_sec else "—"
            disc_name = disc.name if disc else "—"
            lines.append(f"  {ps.scheduled_date} | {disc_name} | {ps.session_type} | {dur}")

    # Recent activities (last 14 days)
    recent_acts = session.exec(
        select(Activity, Discipline)
        .join(Discipline, Activity.discipline_id == Discipline.id, isouter=True)
        .where(Activity.start_time >= today - timedelta(days=14))
        .order_by(Activity.start_time.desc())
    ).all()

    if recent_acts:
        lines.append("\nRecent activities (last 14 days):")
        for act, disc in recent_acts:
            disc_name = disc.name if disc else "Unknown"
            dist = f"{act.distance_m / 1000:.1f}km" if act.distance_m else f"{act.duration_sec // 60}min"
            lines.append(f"  {act.start_time.date()} | {disc_name} | {dist}")

    # Recent habits (last 7 days)
    recent_habits = session.exec(
        select(HabitLog)
        .where(HabitLog.log_date >= today - timedelta(days=7))
        .order_by(HabitLog.log_date.desc())
    ).all()

    if recent_habits:
        lines.append("\nRecent habits (last 7 days):")
        for h in recent_habits:
            parts = [str(h.log_date)]
            if h.sleep_hours is not None:
                parts.append(f"sleep {h.sleep_hours}h")
            if h.mood is not None:
                parts.append(f"mood {h.mood}/5")
            if h.weight_kg is not None:
                parts.append(f"weight {h.weight_kg}kg")
            lines.append("  " + " | ".join(parts))

    return "\n".join(lines)


def build_system_prompt(session: Session, event_id: int) -> str:
    soul = load_soul()
    memory = load_memory(session, event_id)
    snapshot = _athlete_snapshot(session, event_id)

    parts = [soul]
    if memory:
        parts.append(f"\n[ATHLETE MEMORY]\n{memory}")
    if snapshot:
        parts.append(f"\n[ATHLETE SNAPSHOT]\n{snapshot}")

    return "\n".join(parts)


def load_history(session: Session, event_id: int) -> list[dict[str, str]]:
    from trainpath.models.coach import CoachMessage
    messages = session.exec(
        select(CoachMessage)
        .where(CoachMessage.event_id == event_id)
        .order_by(CoachMessage.created_at.desc())
        .limit(_MAX_HISTORY_TURNS)
    ).all()
    # Reverse to chronological order
    return [{"role": m.role, "content": m.content} for m in reversed(messages)]
```

- [ ] **Step 3: Verify import works**

```bash
cd backend
.venv/Scripts/python -c "from trainpath.services.coach_context import build_system_prompt, load_soul; print(load_soul()[:50])"
```

Expected: prints first 50 chars of SOUL.md

- [ ] **Step 4: Commit**

```bash
git add backend/data/coach_soul.md backend/src/trainpath/services/coach_context.py
git commit -m "feat: coach soul file and context assembly service"
```

---

## Task 6: Coach backend endpoint + router

**Files:**
- Create: `backend/src/trainpath/api/v1/coach.py`
- Modify: `backend/src/trainpath/api/v1/router.py`

- [ ] **Step 1: Create `coach.py`**

```python
# backend/src/trainpath/api/v1/coach.py
"""AI Coach endpoints."""

import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from trainpath.db import get_session
from trainpath.models.coach import CoachMemory, CoachMessage
from trainpath.services.coach_context import build_system_prompt, load_history
from trainpath.services.llm_client import DEFAULT_MODELS, call_llm

logger = logging.getLogger(__name__)

router = APIRouter(tags=["coach"])

_MEMORY_UPDATE_PROMPT = """\
Review the current athlete memory below and the new conversation turn.
If any new facts, goals, concerns, or milestones worth remembering long-term were mentioned,
return the updated memory as plain text (max 1500 tokens, replace/update facts rather than appending).
If nothing significant was said, return the memory unchanged. Return ONLY the memory text, no preamble.

Current memory:
{memory}

New turn:
User: {user_message}
Coach: {coach_reply}"""


class CoachChatRequest(BaseModel):
    event_id: int
    message: str
    provider: str | None = None
    api_key: str | None = None
    base_url: str | None = None


class CoachChatResponse(BaseModel):
    reply: str


@router.post("/coach/chat")
def coach_chat(
    data: CoachChatRequest,
    session: Session = Depends(get_session),
) -> CoachChatResponse:
    if not data.provider or not (data.api_key or data.base_url):
        raise HTTPException(
            status_code=400,
            detail="An LLM API key is required to use the AI coach. Add one in Settings.",
        )

    system = build_system_prompt(session, data.event_id)
    history = load_history(session, data.event_id)
    messages = history + [{"role": "user", "content": data.message}]

    model = DEFAULT_MODELS["coach"].get(data.provider, "gpt-4o-mini")

    reply = call_llm(
        provider=data.provider,
        api_key=data.api_key or "",
        model=model,
        system=system,
        messages=messages,
        base_url=data.base_url,
    )

    # Persist both turns
    session.add(CoachMessage(event_id=data.event_id, role="user", content=data.message))
    session.add(CoachMessage(event_id=data.event_id, role="coach", content=reply))
    session.commit()

    # Update memory (fire-and-forget — failure must not affect the response)
    _try_update_memory(session, data, reply)

    return CoachChatResponse(reply=reply)


@router.get("/coach/messages")
def get_coach_messages(
    event_id: int,
    session: Session = Depends(get_session),
) -> list[CoachMessage]:
    return list(
        session.exec(
            select(CoachMessage)
            .where(CoachMessage.event_id == event_id)
            .order_by(CoachMessage.created_at.asc())
            .limit(50)
        ).all()
    )


def _try_update_memory(session: Session, data: CoachChatRequest, reply: str) -> None:
    try:
        mem = session.exec(
            select(CoachMemory).where(CoachMemory.event_id == data.event_id)
        ).first()
        current_memory = mem.content if mem else ""

        prompt = _MEMORY_UPDATE_PROMPT.format(
            memory=current_memory or "(empty)",
            user_message=data.message,
            coach_reply=reply,
        )
        model = DEFAULT_MODELS["coach"].get(data.provider, "gpt-4o-mini")
        updated = call_llm(
            provider=data.provider,
            api_key=data.api_key or "",
            model=model,
            system="You are a memory curator for a coaching system.",
            messages=[{"role": "user", "content": prompt}],
            base_url=data.base_url,
        )

        if mem:
            mem.content = updated
            mem.updated_at = datetime.utcnow()
            session.add(mem)
        else:
            session.add(CoachMemory(event_id=data.event_id, content=updated))
        session.commit()
    except Exception:
        logger.exception("Memory update failed (non-fatal)")
```

- [ ] **Step 2: Register in `router.py`**

```python
# backend/src/trainpath/api/v1/router.py
"""v1 API router. Mounts all v1 endpoint modules."""

from fastapi import APIRouter

from trainpath.api.v1.activities import router as activities_router
from trainpath.api.v1.coach import router as coach_router
from trainpath.api.v1.events import router as events_router
from trainpath.api.v1.habits import router as habits_router
from trainpath.api.v1.health import router as health_router
from trainpath.api.v1.integrations import router as integrations_router
from trainpath.api.v1.plans import router as plans_router
from trainpath.api.v1.reset import router as reset_router
from trainpath.api.v1.sessions import router as sessions_router

router = APIRouter(prefix="/api/v1")
router.include_router(health_router)
router.include_router(events_router)
router.include_router(plans_router)
router.include_router(sessions_router)
router.include_router(activities_router)
router.include_router(habits_router)
router.include_router(reset_router)
router.include_router(integrations_router)
router.include_router(coach_router)
```

- [ ] **Step 3: Verify app starts**

```bash
cd backend
.venv/Scripts/python -c "from trainpath.main import create_app; app = create_app(); print([r.path for r in app.routes if 'coach' in r.path])"
```

Expected: `['/api/v1/coach/chat', '/api/v1/coach/messages']`

- [ ] **Step 4: Commit**

```bash
git add backend/src/trainpath/api/v1/coach.py backend/src/trainpath/api/v1/router.py
git commit -m "feat: coach chat and messages endpoints"
```

---

## Task 7: Coach endpoint tests

**Files:**
- Create: `backend/tests/api/test_coach.py`

- [ ] **Step 1: Write the tests**

```python
# backend/tests/api/test_coach.py
"""Tests for coach endpoints."""

from unittest.mock import patch

from fastapi.testclient import TestClient


def test_chat_requires_api_key(client: TestClient) -> None:
    response = client.post(
        "/api/v1/coach/chat",
        json={"event_id": 1, "message": "hello", "provider": None, "api_key": None},
    )
    assert response.status_code == 400
    assert "LLM API key" in response.json()["detail"]


def test_chat_requires_provider(client: TestClient) -> None:
    response = client.post(
        "/api/v1/coach/chat",
        json={"event_id": 1, "message": "hello", "provider": None, "api_key": "sk-test"},
    )
    assert response.status_code == 400


def test_get_messages_empty(client: TestClient) -> None:
    response = client.get("/api/v1/coach/messages?event_id=9999")
    assert response.status_code == 200
    assert response.json() == []


def test_chat_returns_reply(client: TestClient) -> None:
    with patch("trainpath.api.v1.coach.call_llm", return_value="Great question!") as mock_llm:
        with patch("trainpath.api.v1.coach._try_update_memory"):
            response = client.post(
                "/api/v1/coach/chat",
                json={
                    "event_id": 1,
                    "message": "How is my training?",
                    "provider": "anthropic",
                    "api_key": "sk-ant-test",
                },
            )
    assert response.status_code == 200
    assert response.json()["reply"] == "Great question!"
    mock_llm.assert_called_once()


def test_chat_persists_messages(client: TestClient) -> None:
    with patch("trainpath.api.v1.coach.call_llm", return_value="Keep it up!"):
        with patch("trainpath.api.v1.coach._try_update_memory"):
            client.post(
                "/api/v1/coach/chat",
                json={
                    "event_id": 42,
                    "message": "Am I on track?",
                    "provider": "openai",
                    "api_key": "sk-test",
                },
            )

    response = client.get("/api/v1/coach/messages?event_id=42")
    assert response.status_code == 200
    messages = response.json()
    assert len(messages) == 2
    assert messages[0]["role"] == "user"
    assert messages[0]["content"] == "Am I on track?"
    assert messages[1]["role"] == "coach"
    assert messages[1]["content"] == "Keep it up!"
```

- [ ] **Step 2: Run the tests**

```bash
cd backend
.venv/Scripts/python -m pytest tests/api/test_coach.py -v
```

Expected: 5 tests PASS

- [ ] **Step 3: Run full test suite**

```bash
cd backend
.venv/Scripts/python -m pytest tests/ -v
```

Expected: all tests PASS

- [ ] **Step 4: Commit**

```bash
git add backend/tests/api/test_coach.py
git commit -m "test: coach endpoint unit tests"
```

---

## Task 8: Frontend — schema, client, and AICoach wiring

**Files:**
- Modify: `frontend/src/api/schema.ts`
- Modify: `frontend/src/api/client.ts`
- Modify: `frontend/src/pages/AICoach.tsx`
- Modify: `frontend/src/pages/wizard/Step5LLMKey.tsx`
- Modify: `frontend/src/pages/Settings.tsx`

- [ ] **Step 1: Add types to `schema.ts`**

Add these interfaces to the end of `frontend/src/api/schema.ts` (before the closing, after existing interfaces):

```typescript
export interface CoachMessage {
  id: number;
  event_id: number;
  role: "user" | "coach";
  content: string;
  created_at: string;
}

export interface CoachChatRequest {
  event_id: number;
  message: string;
  provider: string | null;
  api_key: string | null;
  base_url: string | null;
}

export interface CoachChatResponse {
  reply: string;
}
```

Also update `PlanGenerateRequest` (find the existing interface and add `base_url`):

```typescript
export interface PlanGenerateRequest {
  event_id: number;
  constraints?: Record<string, unknown>;
  provider?: string | null;
  api_key?: string | null;
  base_url?: string | null;
}
```

- [ ] **Step 2: Add methods to `client.ts`**

Add these imports at the top of `client.ts`:

```typescript
import type {
  Activity,
  ActivityCreate,
  CoachChatRequest,
  CoachChatResponse,
  CoachMessage,
  Discipline,
  DisciplineCreate,
  Event,
  EventCreate,
  HabitLog,
  HabitLogCreate,
  Plan,
  PlanGenerateRequest,
  PlannedSession,
  Week,
} from "./schema";
```

Add these two methods to the `api` object in `client.ts` (after the existing `generatePlan` method):

```typescript
  // Coach
  coachChat: (data: CoachChatRequest) =>
    request<CoachChatResponse>("/api/v1/coach/chat", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getCoachMessages: (eventId: number) =>
    request<CoachMessage[]>(`/api/v1/coach/messages?event_id=${eventId}`),
```

- [ ] **Step 3: Update `Step5LLMKey.tsx` to store `base_url` separately**

Find the `validate` function and update the `isValid` branch's `update` call:

```typescript
// In Step5LLMKey.tsx, inside validate():
if (isValid) {
  setStatus("valid");
  if (provider === "custom") {
    localStorage.setItem("trainpath_llm_base_url", key);
    localStorage.removeItem("trainpath_llm_key");
  } else {
    localStorage.setItem("trainpath_llm_key", key);
    localStorage.removeItem("trainpath_llm_base_url");
  }
  localStorage.setItem("trainpath_llm_provider", provider);
  update({ llmKey: key, llmProvider: provider, hasKey: true });
} else {
  setStatus("invalid");
}
```

- [ ] **Step 4: Update `Settings.tsx` to pass `base_url`**

In `Settings.tsx`, find the `regenerateMut` mutation and update it to read `base_url`:

```typescript
const regenerateMut = useMutation({
  mutationFn: async () => {
    const event = eventQ.data;
    if (!event) throw new Error("No active event");
    const provider = localStorage.getItem("trainpath_llm_provider");
    const storedKey = localStorage.getItem("trainpath_llm_key");
    const storedBaseUrl = localStorage.getItem("trainpath_llm_base_url");
    return api.generatePlan({
      event_id: event.id,
      provider: provider || null,
      api_key: storedKey || null,
      base_url: storedBaseUrl || null,
    });
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["plan"] });
    queryClient.invalidateQueries({ queryKey: ["sessions"] });
  },
});
```

- [ ] **Step 5: Replace `AICoach.tsx` with real API integration**

```typescript
// frontend/src/pages/AICoach.tsx
import { useEffect, useRef, useState } from "react";
import { Send, Bot, User, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { CoachMessage } from "@/api/schema";

function formatTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function AICoach() {
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const provider = localStorage.getItem("trainpath_llm_provider");
  const apiKey = localStorage.getItem("trainpath_llm_key");
  const baseUrl = localStorage.getItem("trainpath_llm_base_url");
  const hasKey = !!(apiKey || baseUrl);

  const eventQ = useQuery({
    queryKey: ["event", "current"],
    queryFn: api.getCurrentEvent,
  });

  const messagesQ = useQuery({
    queryKey: ["coach", "messages", eventQ.data?.id],
    queryFn: () => api.getCoachMessages(eventQ.data!.id),
    enabled: !!eventQ.data,
  });

  const chatMut = useMutation({
    mutationFn: (message: string) =>
      api.coachChat({
        event_id: eventQ.data!.id,
        message,
        provider: provider || null,
        api_key: apiKey || null,
        base_url: baseUrl || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach", "messages"] });
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messagesQ.data, chatMut.isPending]);

  const send = () => {
    if (!input.trim() || chatMut.isPending) return;
    chatMut.mutate(input.trim());
    setInput("");
  };

  if (eventQ.isLoading) return null;

  if (!eventQ.data) {
    return (
      <div className="flex flex-col h-full max-w-4xl mx-auto items-center justify-center text-center gap-3">
        <Sparkles className="w-8 h-8 text-cyan opacity-50" />
        <p className="text-text-dim text-sm">Set up your event in the wizard first to enable the AI coach.</p>
      </div>
    );
  }

  const messages: CoachMessage[] = messagesQ.data ?? [];

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-full bg-cyan/20 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-cyan" />
        </div>
        <div>
          <h1 className="font-heading text-xl font-bold text-text">AI Coach</h1>
          <p className="text-xs text-text-mute font-mono">Ask about your plan, progress, or any concerns</p>
        </div>
      </div>

      {!hasKey && (
        <div className="mb-3 px-3 py-2 rounded-lg border border-line bg-bg-2 text-xs text-text-dim">
          Add an LLM key in <span className="text-cyan">Settings</span> to enable the AI coach.
        </div>
      )}

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4 min-h-0">
        {messages.length === 0 && !chatMut.isPending && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-cyan/20 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-cyan" />
            </div>
            <div className="bg-bg-2 border border-line rounded-xl px-4 py-3 text-sm text-text leading-relaxed max-w-[70%]">
              Hey — I'm your training coach. Ask me about your plan, a specific discipline, how to handle fatigue, or anything else on your mind.
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={["flex gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row"].join(" ")}
          >
            <div
              className={[
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                msg.role === "coach" ? "bg-cyan/20" : "bg-bg-3 border border-line",
              ].join(" ")}
            >
              {msg.role === "coach" ? (
                <Bot className="w-4 h-4 text-cyan" />
              ) : (
                <User className="w-4 h-4 text-text-dim" />
              )}
            </div>
            <div
              className={[
                "max-w-[70%] rounded-xl px-4 py-3 text-sm leading-relaxed",
                msg.role === "coach"
                  ? "bg-bg-2 border border-line text-text"
                  : "bg-cyan text-bg",
              ].join(" ")}
            >
              {msg.content}
              <div className={["text-[10px] font-mono mt-1.5", msg.role === "coach" ? "text-text-mute" : "text-cyan-dim"].join(" ")}>
                {formatTime(new Date(msg.created_at))}
              </div>
            </div>
          </div>
        ))}

        {chatMut.isPending && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-cyan/20 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-cyan" />
            </div>
            <div className="bg-bg-2 border border-line rounded-xl px-4 py-3">
              <Loader2 className="w-4 h-4 text-cyan animate-spin" />
            </div>
          </div>
        )}

        {chatMut.isError && (
          <p className="text-xs text-danger px-2">
            {chatMut.error instanceof Error ? chatMut.error.message : "Failed to get response"}
          </p>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 flex gap-2">
        <input
          className="flex-1 bg-bg-3 border border-line rounded-lg px-4 py-2.5 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
          placeholder={hasKey ? "Ask your coach anything..." : "Add an LLM key in Settings to chat"}
          value={input}
          disabled={!hasKey}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <Button onClick={send} disabled={!input.trim() || chatMut.isPending || !hasKey}>
          <Send className="w-4 h-4" />
        </Button>
      </div>

      {/* Suggested prompts */}
      <div className="flex flex-wrap gap-2 mt-3">
        {["How's my swim looking?", "I'm feeling tired", "When do I start open water?", "Review my week"].map(
          (prompt) => (
            <button
              key={prompt}
              onClick={() => setInput(prompt)}
              disabled={!hasKey}
              className="text-xs px-2.5 py-1.5 rounded-md border border-line text-text-dim hover:text-cyan hover:border-cyan transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {prompt}
            </button>
          )
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Update `Step6Plan.tsx` to use `base_url` (same pattern)**

In `frontend/src/pages/wizard/Step6Plan.tsx`, find the `generatePlan` call and update:

```typescript
// In Step6Plan.tsx, inside the wizard submit:
const provider = localStorage.getItem("trainpath_llm_provider");
const apiKey = localStorage.getItem("trainpath_llm_key");
const baseUrl = localStorage.getItem("trainpath_llm_base_url");
await api.generatePlan({
  event_id: event.id,
  constraints: data.constraints || {},
  provider: provider || null,
  api_key: apiKey || null,
  base_url: baseUrl || null,
});
```

- [ ] **Step 7: Verify TypeScript compiles**

```bash
cd frontend
pnpm tsc --noEmit
```

Expected: no errors

- [ ] **Step 8: Start the dev server and manually verify**

```bash
# Terminal 1 — backend
cd backend && .venv/Scripts/uvicorn trainpath.main:app --reload

# Terminal 2 — frontend
cd frontend && pnpm dev
```

Open `http://localhost:5173`, navigate to AI Coach. Verify:
- Without API key: shows the "Add an LLM key" notice, input is disabled
- With API key set in Settings: input is enabled
- After sending a message (with a real key): reply appears, messages persist on refresh

- [ ] **Step 9: Commit**

```bash
git add frontend/src/api/schema.ts frontend/src/api/client.ts
git add frontend/src/pages/AICoach.tsx frontend/src/pages/wizard/Step5LLMKey.tsx
git add frontend/src/pages/wizard/Step6Plan.tsx frontend/src/pages/Settings.tsx
git commit -m "feat: wire AI coach frontend to real LLM backend"
```
