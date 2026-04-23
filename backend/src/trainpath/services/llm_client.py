"""LLM client for plan generation and coaching.

Uses official OpenAI and Anthropic SDKs for reliable retries, structured outputs,
and clean error handling. Supports OpenRouter and custom OpenAI-compatible endpoints.
"""

import json
from typing import Any

from anthropic import Anthropic
from openai import OpenAI

from trainpath.models import Discipline, Event
from trainpath.services.plan_schema import PlanSchema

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

OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"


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


class LLMProviderError(Exception):
    """Raised when an LLM provider returns a non-2xx response or connection fails."""

    def __init__(self, status_code: int, detail: str) -> None:
        self.status_code = status_code
        self.detail = detail
        super().__init__(f"LLM provider error {status_code}: {detail}")


def _get_openai_client(api_key: str, base_url: str | None = None) -> OpenAI:
    """Return a configured OpenAI SDK client."""
    return OpenAI(api_key=api_key, base_url=base_url, max_retries=3)


def _get_anthropic_client(api_key: str) -> Anthropic:
    """Return a configured Anthropic SDK client."""
    return Anthropic(api_key=api_key, max_retries=3)


def _extract_openai_status(exc: Exception) -> int:
    """Try to extract an HTTP status code from an OpenAI SDK exception."""
    return getattr(exc, "status_code", None) or 500


def _extract_anthropic_status(exc: Exception) -> int:
    """Try to extract an HTTP status code from an Anthropic SDK exception."""
    response = getattr(exc, "response", None)
    return getattr(response, "status_code", None) or 500


def _call_openai_chat(
    client: OpenAI,
    model: str,
    messages: list[dict[str, str]],
    max_tokens: int,
    timeout: float,
    response_format: dict[str, Any] | None = None,
) -> str:
    """Make a chat completion request via the OpenAI SDK."""
    kwargs: dict[str, Any] = {
        "model": model,
        "messages": messages,
        "temperature": 0.4,
        "max_tokens": max_tokens,
        "timeout": timeout,
    }
    if response_format is not None:
        kwargs["response_format"] = response_format

    try:
        completion = client.chat.completions.create(**kwargs)
    except Exception as exc:
        raise LLMProviderError(_extract_openai_status(exc), str(exc)) from exc

    content = completion.choices[0].message.content
    if content is None:
        raise LLMProviderError(500, "OpenAI returned empty content")
    return content


def _call_anthropic_chat(
    client: Anthropic,
    model: str,
    system: str,
    messages: list[dict[str, str]],
    max_tokens: int,
    timeout: float,
) -> str:
    """Make a messages request via the Anthropic SDK."""
    try:
        response = client.messages.create(
            model=model,
            max_tokens=max_tokens,
            system=system,
            messages=[m for m in messages if m["role"] != "system"],
            timeout=timeout,
        )
    except Exception as exc:
        raise LLMProviderError(_extract_anthropic_status(exc), str(exc)) from exc

    return response.content[0].text


def call_llm(
    provider: str,
    api_key: str,
    model: str,
    system: str,
    messages: list[dict[str, str]],
    base_url: str | None = None,
    max_tokens: int = 4096,
    response_format: dict[str, Any] | None = None,
    timeout: float = 120,
) -> str:
    """Generic LLM call for chat or plan generation.

    Uses official SDKs under the hood for retries and reliable error handling.
    """
    if provider == "anthropic":
        client = _get_anthropic_client(api_key)
        return _call_anthropic_chat(client, model, system, messages, max_tokens, timeout)

    # OpenAI-compatible path (openai, openrouter, custom)
    resolved_base_url: str | None = None
    if provider == "openrouter":
        resolved_base_url = OPENROUTER_BASE_URL
    elif provider == "custom":
        if not base_url:
            raise ValueError("base_url is required when provider='custom'")
        resolved_base_url = base_url

    client = _get_openai_client(api_key, resolved_base_url)
    full_messages = [{"role": "system", "content": system}]
    full_messages.extend([m for m in messages if m["role"] != "system"])
    return _call_openai_chat(client, model, full_messages, max_tokens, timeout, response_format)


def _generate_plan_openai_parsed(
    api_key: str,
    model: str,
    system: str,
    user_prompt: str,
    max_tokens: int,
    timeout: float,
) -> tuple[dict[str, Any], str]:
    """Use OpenAI's native Pydantic parsing for guaranteed structured output."""
    client = _get_openai_client(api_key)
    messages = [
        {"role": "system", "content": system},
        {"role": "user", "content": user_prompt},
    ]
    try:
        completion = client.beta.chat.completions.parse(
            model=model,
            messages=messages,
            response_format=PlanSchema,
            max_tokens=max_tokens,
            timeout=timeout,
        )
    except Exception as exc:
        raise LLMProviderError(_extract_openai_status(exc), str(exc)) from exc

    message = completion.choices[0].message
    if message.refusal:
        raise LLMProviderError(400, f"Model refused to generate plan: {message.refusal}")
    if message.parsed is None:
        raise LLMProviderError(500, "OpenAI returned no parsed content")

    raw = message.content or message.parsed.model_dump_json()
    return message.parsed.model_dump(mode="json"), raw


def _parse_plan_from_text(raw: str) -> dict[str, Any]:
    """Strip markdown fences and validate raw JSON text against PlanSchema."""
    text = raw.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    text = text.strip()

    validated = PlanSchema.model_validate_json(text)
    return validated.model_dump(mode="json")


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

    # For OpenAI, use native Pydantic parsing (guaranteed schema compliance).
    if provider == "openai":
        return _generate_plan_openai_parsed(
            api_key=api_key,
            model=resolved_model,
            system=PLAN_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            max_tokens=32000,
            timeout=300,
        )

    # For Anthropic, OpenRouter, and custom endpoints, fall back to generic chat
    # plus manual JSON validation.
    response_format: dict[str, Any] | None = {
        "type": "json_schema",
        "json_schema": {
            "name": "training_plan",
            "strict": False,
            "schema": PlanSchema.model_json_schema(),
        },
    }

    raw = call_llm(
        provider=provider,
        api_key=api_key,
        model=resolved_model,
        system=PLAN_SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_prompt}],
        base_url=base_url,
        max_tokens=32000,
        response_format=response_format,
        timeout=300,
    )

    return _parse_plan_from_text(raw), raw
