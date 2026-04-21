"""LLM client for plan generation.

Supports Anthropic, OpenAI, OpenRouter, and custom OpenAI-compatible endpoints.
"""

import json
from typing import Any

import httpx

from trainpath.models import Discipline, Event

DEFAULT_MODELS: dict[str, str] = {
    "anthropic": "claude-3-5-sonnet-20241022",
    "openai": "gpt-4o",
    "openrouter": "anthropic/claude-3.5-sonnet",
}

BASE_URLS: dict[str, str] = {
    "anthropic": "https://api.anthropic.com/v1/messages",
    "openai": "https://api.openai.com/v1/chat/completions",
    "openrouter": "https://openrouter.ai/api/v1/chat/completions",
}


SYSTEM_PROMPT = """You are an expert triathlon and endurance sport coach. You create personalized, periodized training plans.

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


def _build_user_prompt(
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


def _call_anthropic(api_key: str, model: str, system: str, user: str) -> str:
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
            "messages": [{"role": "user", "content": user}],
        },
        timeout=120,
    )
    resp.raise_for_status()
    data = resp.json()
    return data["content"][0]["text"]


def _call_openai_compatible(url: str, api_key: str, model: str, system: str, user: str) -> str:
    headers = {
        "authorization": f"Bearer {api_key}",
        "content-type": "application/json",
    }
    if "openrouter" in url:
        headers["http-referer"] = "http://localhost:5173"
        headers["x-title"] = "Trainpath"

    resp = httpx.post(
        url,
        headers=headers,
        json={
            "model": model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": 0.4,
            "max_tokens": 4096,
        },
        timeout=120,
    )
    resp.raise_for_status()
    data = resp.json()
    return data["choices"][0]["message"]["content"]


def generate_plan_with_llm(
    provider: str,
    api_key: str,
    event: Event,
    disciplines: list[Discipline],
    constraints: dict[str, Any] | None,
) -> dict[str, Any]:
    """Call the configured LLM and return parsed plan JSON."""
    from datetime import date
    weeks_available = max(4, (event.event_date - date.today()).days // 7)

    user_prompt = _build_user_prompt(event, disciplines, constraints or {}, weeks_available)
    model = DEFAULT_MODELS.get(provider, "gpt-4o")

    if provider == "anthropic":
        raw = _call_anthropic(api_key, model, SYSTEM_PROMPT, user_prompt)
    elif provider == "custom":
        raw = _call_openai_compatible(api_key, model, SYSTEM_PROMPT, user_prompt)
    else:
        url = BASE_URLS.get(provider, BASE_URLS["openai"])
        raw = _call_openai_compatible(url, api_key, model, SYSTEM_PROMPT, user_prompt)

    # Extract JSON from markdown code block if present
    text = raw.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    text = text.strip()

    parsed = json.loads(text)
    parsed["_raw"] = raw
    return parsed
