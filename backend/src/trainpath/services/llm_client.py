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
        "anthropic": "claude-sonnet-4-6",
        "openai": "gpt-4.1",
        "openrouter": "openai/gpt-4.1",
    },
    "coach": {
        "anthropic": "claude-haiku-4-5-20251001",
        "openai": "gpt-4.1-mini",
        "openrouter": "openai/gpt-4.1-mini",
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


def _call_anthropic(api_key: str, model: str, system: str, messages: list[dict[str, str]], max_tokens: int = 4096) -> str:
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
            "max_tokens": max_tokens,
            "system": system,
            "messages": anthropic_messages,
        },
        timeout=120,
    )
    resp.raise_for_status()
    data = resp.json()
    return data["content"][0]["text"]


class LLMProviderError(Exception):
    """Raised when an LLM provider returns a non-2xx response."""

    def __init__(self, status_code: int, detail: str) -> None:
        self.status_code = status_code
        self.detail = detail
        super().__init__(f"LLM provider error {status_code}: {detail}")


def _call_openai_compatible(url: str, api_key: str, model: str, system: str, messages: list[dict[str, str]], max_tokens: int = 4096) -> str:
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
            "max_tokens": max_tokens,
        },
        timeout=120,
    )
    if resp.status_code >= 400:
        try:
            body = resp.json()
            err = body.get("error", {})
            msg = err.get("message", resp.text)
        except Exception:
            msg = resp.text
        raise LLMProviderError(resp.status_code, msg)

    data = resp.json()
    return data["choices"][0]["message"]["content"]


def call_llm(
    provider: str,
    api_key: str,
    model: str,
    system: str,
    messages: list[dict[str, str]],
    base_url: str | None = None,
    max_tokens: int = 4096,
) -> str:
    """Generic LLM call for chat or plan generation."""
    if provider == "anthropic":
        return _call_anthropic(api_key, model, system, messages, max_tokens=max_tokens)
    elif provider == "custom":
        if not base_url:
            raise ValueError("base_url is required when provider='custom'")
        return _call_openai_compatible(base_url, api_key, model, system, messages, max_tokens=max_tokens)
    else:
        url = BASE_URLS.get(provider, BASE_URLS["openai"])
        return _call_openai_compatible(url, api_key, model, system, messages, max_tokens=max_tokens)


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
        max_tokens=8192,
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
