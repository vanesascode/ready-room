import json
from collections.abc import Callable

import httpx2
import pytest
from pydantic import BaseModel, SecretStr

from server.ai.llm_client import ANALYSIS, AiRequest, AnthropicClient, LLMFailed, Reply
from server.ai.privacy_filter import Source
from server.config import Settings, load_api_key

KEY = "sk-secret-key"
REQUEST = AiRequest(ANALYSIS, "Resume", [Source("cv", "uno"), Source("oferta", "dos")])
CONTENT = "<cv>\nuno\n</cv>\n\n<oferta>\ndos\n</oferta>"


class Answer(BaseModel):
    text: str


def client(handler: Callable[[httpx2.Request], httpx2.Response]) -> AnthropicClient:
    llm = AnthropicClient(SecretStr(KEY))
    fake_network = httpx2.Client(transport=httpx2.MockTransport(handler))
    llm._client = llm._client.with_options(http_client=fake_network)
    return llm


def test_it_sends_the_texts_with_low_effort_and_reads_the_answer() -> None:
    sent: list[httpx2.Request] = []

    def answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(request)
        return httpx2.Response(
            200,
            json={
                "id": "msg_1",
                "type": "message",
                "role": "assistant",
                "model": ANALYSIS.model,
                "content": [
                    {"type": "thinking", "thinking": "", "signature": "x"},
                    {"type": "text", "text": '{"text": "hola"}'},
                ],
                "stop_reason": "end_turn",
                "stop_sequence": None,
                "usage": {"input_tokens": 12, "output_tokens": 5},
            },
        )

    reply = client(answer).complete(REQUEST, Answer, 30)
    assert reply == Reply('{"text": "hola"}', "end_turn", 12, 5)
    body = json.loads(sent[0].content)
    assert body["model"] == "claude-haiku-5-5"
    assert body["system"] == "Resume"
    assert body["messages"] == [{"role": "user", "content": CONTENT}]
    assert body["output_config"]["effort"] == "low"
    assert body["output_config"]["format"]["type"] == "json_schema"
    assert body["max_tokens"] == ANALYSIS.max_output_tokens


def test_it_counts_the_same_texts() -> None:
    def answer(request: httpx2.Request) -> httpx2.Response:
        assert request.url.path == "/v1/messages/count_tokens"
        assert json.loads(request.content)["messages"][0]["content"] == CONTENT
        return httpx2.Response(200, json={"input_tokens": 42})

    assert client(answer).count_tokens(REQUEST, Answer, 30) == 42


@pytest.mark.parametrize(
    ("status", "retryable"), [(429, True), (500, True), (529, True), (401, False)]
)
def test_an_error_is_not_repeated_here_and_hides_its_details(
    status: int, retryable: bool
) -> None:
    calls: list[int] = []

    def answer(_: httpx2.Request) -> httpx2.Response:
        calls.append(1)
        return httpx2.Response(status, json={"error": {"message": f"{KEY} uno"}})

    with pytest.raises(LLMFailed) as error:
        client(answer).complete(REQUEST, Answer, 30)
    assert len(calls) == 1
    assert str(error.value) == f"status_{status}"
    assert (error.value.retryable, error.value.maybe_charged) == (retryable, False)


@pytest.mark.parametrize("cut", [httpx2.ReadTimeout, httpx2.ReadError])
def test_a_cut_may_have_been_charged(cut: type[httpx2.TransportError]) -> None:
    def answer(request: httpx2.Request) -> httpx2.Response:
        raise cut("cut", request=request)

    with pytest.raises(LLMFailed) as error:
        client(answer).complete(REQUEST, Answer, 30)
    assert (error.value.retryable, error.value.maybe_charged) == (False, True)


@pytest.mark.parametrize(
    ("body", "kind"),
    [('{"a', "application/json"), ("<html>", "text/html"), ("{}", "application/json")],
)
def test_a_damaged_answer_may_have_been_charged(body: str, kind: str) -> None:
    def answer(_: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(200, text=body, headers={"content-type": kind})

    with pytest.raises(LLMFailed) as error:
        client(answer).complete(REQUEST, Answer, 30)
    assert str(error.value) == "damaged_response"
    assert (error.value.retryable, error.value.maybe_charged) == (False, True)


@pytest.mark.parametrize("value", ["", "  "])
def test_a_blank_key_is_a_missing_key(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("ANTHROPIC_API_KEY", value)
    assert load_api_key() is None


def test_the_key_is_not_shown_when_printed(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("ANTHROPIC_API_KEY", KEY)
    assert KEY not in repr(load_api_key())
