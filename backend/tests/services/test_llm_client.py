"""Unit tests for llm_client bug fixes."""

from unittest.mock import MagicMock, patch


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


def test_call_llm_custom_requires_base_url():
    from trainpath.services.llm_client import call_llm
    import pytest

    with pytest.raises(ValueError, match="base_url is required"):
        call_llm(
            provider="custom",
            api_key="",
            model="llama3",
            system="You are a coach.",
            messages=[{"role": "user", "content": "hi"}],
            base_url=None,
        )
