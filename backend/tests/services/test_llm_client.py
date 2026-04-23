"""Unit tests for llm_client SDK integration."""

from datetime import date, timedelta
from unittest.mock import MagicMock, patch

import pytest

from trainpath.services.llm_client import (
    LLMProviderError,
    call_llm,
    generate_plan_with_llm,
)


def _mock_openai_client(content: str) -> MagicMock:
    """Return a mock OpenAI client that returns the given content."""
    mock_client = MagicMock()
    mock_completion = MagicMock()
    mock_completion.choices[0].message.content = content
    mock_completion.choices[0].message.refusal = None
    mock_client.chat.completions.create.return_value = mock_completion
    return mock_client


def _mock_openai_parsed(parsed: MagicMock, content: str | None = None) -> MagicMock:
    """Return a mock OpenAI client for beta.parse()."""
    mock_client = MagicMock()
    mock_completion = MagicMock()
    mock_completion.choices[0].message.parsed = parsed
    mock_completion.choices[0].message.refusal = None
    mock_completion.choices[0].message.content = content
    mock_client.beta.chat.completions.parse.return_value = mock_completion
    return mock_client


def _mock_anthropic_client(text: str) -> MagicMock:
    """Return a mock Anthropic client that returns the given text."""
    mock_client = MagicMock()
    mock_message = MagicMock()
    mock_message.content = [MagicMock(text=text)]
    mock_client.messages.create.return_value = mock_message
    return mock_client


def test_call_llm_anthropic_routes_correctly():
    with patch("trainpath.services.llm_client._get_anthropic_client") as mock_factory:
        mock_factory.return_value = _mock_anthropic_client("hello anthropic")
        result = call_llm(
            provider="anthropic",
            api_key="sk-ant-test",
            model="claude-3-5-sonnet-20241022",
            system="You are a coach.",
            messages=[{"role": "user", "content": "hi"}],
        )
    assert result == "hello anthropic"
    mock_factory.assert_called_once_with("sk-ant-test")


def test_call_llm_openai_routes_correctly():
    with patch("trainpath.services.llm_client._get_openai_client") as mock_factory:
        mock_factory.return_value = _mock_openai_client("hello openai")
        result = call_llm(
            provider="openai",
            api_key="sk-test",
            model="gpt-4o",
            system="You are a coach.",
            messages=[{"role": "user", "content": "hi"}],
        )
    assert result == "hello openai"
    mock_factory.assert_called_once_with("sk-test", None)


def test_call_llm_openrouter_uses_correct_base_url():
    with patch("trainpath.services.llm_client._get_openai_client") as mock_factory:
        mock_factory.return_value = _mock_openai_client("hello router")
        result = call_llm(
            provider="openrouter",
            api_key="sk-or-test",
            model="openai/gpt-4o",
            system="You are a coach.",
            messages=[{"role": "user", "content": "hi"}],
        )
    assert result == "hello router"
    mock_factory.assert_called_once()
    _, base_url = mock_factory.call_args[0]
    assert "openrouter" in base_url


def test_call_llm_custom_uses_base_url():
    with patch("trainpath.services.llm_client._get_openai_client") as mock_factory:
        mock_factory.return_value = _mock_openai_client("hello local")
        result = call_llm(
            provider="custom",
            api_key="",
            model="llama3",
            system="You are a coach.",
            messages=[{"role": "user", "content": "hi"}],
            base_url="http://localhost:11434/v1/chat/completions",
        )
    assert result == "hello local"
    mock_factory.assert_called_once_with("", "http://localhost:11434/v1/chat/completions")


def test_call_llm_custom_requires_base_url():
    with pytest.raises(ValueError, match="base_url is required"):
        call_llm(
            provider="custom",
            api_key="",
            model="llama3",
            system="You are a coach.",
            messages=[{"role": "user", "content": "hi"}],
            base_url=None,
        )


def test_call_llm_raises_llm_provider_error_on_openai_failure():
    with patch("trainpath.services.llm_client._get_openai_client") as mock_factory:
        mock_client = MagicMock()
        err = Exception("connection refused")
        err.status_code = 503
        mock_client.chat.completions.create.side_effect = err
        mock_factory.return_value = mock_client

        with pytest.raises(LLMProviderError) as exc_info:
            call_llm(
                provider="openai",
                api_key="sk-test",
                model="gpt-4o",
                system="You are a coach.",
                messages=[{"role": "user", "content": "hi"}],
            )
        assert exc_info.value.status_code == 503


def test_generate_plan_returns_tuple_via_anthropic():
    mock_event = MagicMock()
    mock_event.name = "Test Race"
    mock_event.event_type = "triathlon"
    mock_event.event_date = date.today() + timedelta(weeks=20)

    mock_disc = MagicMock()
    mock_disc.name = "Run"
    mock_disc.race_target_value = 10000
    mock_disc.unit = "distance_m"

    plan_json = '{"phases": [], "weeks": []}'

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


def test_generate_plan_uses_openai_sdk_parsed():
    """When provider is openai, generate_plan_with_llm should use SDK parse()."""
    mock_event = MagicMock()
    mock_event.name = "Test Race"
    mock_event.event_type = "triathlon"
    mock_event.event_date = date.today() + timedelta(weeks=20)

    mock_disc = MagicMock()
    mock_disc.name = "Run"
    mock_disc.race_target_value = 10000
    mock_disc.unit = "distance_m"

    mock_parsed = MagicMock()
    mock_parsed.model_dump.return_value = {"phases": [], "weeks": []}
    mock_parsed.model_dump_json.return_value = '{"phases": [], "weeks": []}'

    with patch("trainpath.services.llm_client._get_openai_client") as mock_factory:
        mock_factory.return_value = _mock_openai_parsed(mock_parsed, content='{"phases": [], "weeks": []}')
        result = generate_plan_with_llm(
            provider="openai",
            api_key="sk-test",
            model=None,
            event=mock_event,
            disciplines=[mock_disc],
            constraints=None,
        )

    assert isinstance(result, tuple)
    parsed, raw = result
    assert isinstance(parsed, dict)
    assert parsed == {"phases": [], "weeks": []}
    assert raw == '{"phases": [], "weeks": []}'
