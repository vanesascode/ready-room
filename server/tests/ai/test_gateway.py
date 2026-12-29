import json
from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from server.ai import gateway as ai_gateway
from server.ai.cost_guard import CostLimitReached
from server.ai.gateway import (
    AiBusy,
    AiDisabled,
    AiGateway,
    AiNotConfigured,
    AiRefused,
    RequestTooLarge,
)
from server.ai.llm_client import AiRequest, LLMFailed, Reply, Task
from server.ai.privacy_filter import NoSensitiveTerms, SensitiveTermsFound, Source
from server.ai.switch import AiSwitch
from server.app import create_app
from server.app_config import CONFIG_FILE, AppConfig
from server.config import ConfigError
from server.events.event_log import (
    EVENTS_FILE,
    EventLogNotWritable,
    EventLogUnreadable,
    append_event,
    read_events,
)

NOW = datetime(2026, 12, 26, tzinfo=UTC)
SECRET = "Orión"
TASK = Task("analysis", "claude-haiku-5-5", "low", 10_000, 90)
OK = Reply('{"text": "hola"}', "end_turn", 50_000, 3_000)
OK_COST = 0.0065
HIGHEST_COST = 0.01


class Answer(BaseModel):
    text: str


class FakeClient:
    def __init__(self, *replies: Reply | LLMFailed, tokens: int = 50_000) -> None:
        self.replies = list(replies) or [OK]
        self.tokens = tokens
        self.counts = 0
        self.calls = 0
        self.timeouts: list[float] = []

    def count_tokens(
        self, request: AiRequest, output: type[BaseModel], timeout: float
    ) -> int:
        self.counts += 1
        self.timeouts.append(timeout)
        return self.tokens

    def complete(
        self, request: AiRequest, output: type[BaseModel], timeout: float
    ) -> Reply:
        self.calls += 1
        self.timeouts.append(timeout)
        reply = self.replies.pop(0)
        if isinstance(reply, LLMFailed):
            raise reply
        return reply


def write_config(data_dir: Path, **settings: object) -> None:
    content = json.dumps({"sensitive_terms": [SECRET], **settings})
    (data_dir / CONFIG_FILE).write_text(content, encoding="utf-8")


def request(text: str = "un texto") -> AiRequest:
    return AiRequest(TASK, "Resume", [Source("cv", text)])


def gateway(
    data_dir: Path, client: FakeClient | None, waits: list[float] | None = None
) -> AiGateway:
    sleep = waits.append if waits is not None else lambda _: None
    return AiGateway(data_dir, AiSwitch(data_dir), client, lambda: NOW, sleep)


def spend(data_dir: Path, cost: float) -> None:
    append_event(data_dir, "ai_call", {"cost_eur": cost}, NOW)


def costs(data_dir: Path) -> list[float | None]:
    return [e.cost_eur for e in read_events(data_dir) if e.event == "ai_call"]


@pytest.fixture(autouse=True)
def config(tmp_path: Path) -> None:
    write_config(tmp_path)


def test_an_allowed_request_returns_the_answer_and_saves_its_cost(
    tmp_path: Path,
) -> None:
    assert gateway(tmp_path, FakeClient()).ask(request(), Answer).text == "hola"
    started, saved = map(
        json.loads, (tmp_path / EVENTS_FILE).read_text(encoding="utf-8").splitlines()
    )
    assert started == {
        "at": "2026-12-26T00:00:00Z",
        "event": "ai_call_started",
        "call_id": saved.pop("call_id"),
        "task": "analysis",
        "model": "claude-haiku-5-5",
        "cost_eur": HIGHEST_COST,
    }
    assert saved.pop("duration_ms") >= 0
    assert saved == {
        "at": "2026-12-26T00:00:00Z",
        "event": "ai_call",
        "task": "analysis",
        "model": "claude-haiku-5-5",
        "cost_eur": OK_COST,
        "outcome": "ok",
        "input_tokens": 50_000,
        "output_tokens": 3_000,
    }


def turn_off(data_dir: Path) -> None:
    AiSwitch(data_dir).set_enabled(AppConfig(), False, NOW)


def damage_the_log(data_dir: Path) -> None:
    (data_dir / EVENTS_FILE).write_text("{", encoding="utf-8")


def damage_the_config(data_dir: Path) -> None:
    (data_dir / CONFIG_FILE).write_text("{", encoding="utf-8")


@pytest.mark.parametrize(
    ("prepare", "text", "error"),
    [
        (turn_off, "limpio", AiDisabled),
        (lambda d: write_config(d, ai_enabled=False), "limpio", AiDisabled),
        (lambda d: write_config(d, sensitive_terms=[]), "limpio", NoSensitiveTerms),
        (lambda _: None, "soy de orion", SensitiveTermsFound),
        (damage_the_log, "limpio", EventLogUnreadable),
        (damage_the_config, "limpio", ConfigError),
    ],
)
def test_a_block_sends_nothing_to_the_ai(
    tmp_path: Path,
    prepare: Callable[[Path], None],
    text: str,
    error: type[Exception],
) -> None:
    prepare(tmp_path)
    client = FakeClient()
    with pytest.raises(error):
        gateway(tmp_path, client).ask(request(text), Answer)
    assert (client.counts, client.calls) == (0, 0)


@pytest.mark.parametrize(("spent", "counts"), [(10, 0), (9.995, 1)])
def test_the_cost_limit_stops_the_call(
    tmp_path: Path, spent: float, counts: int
) -> None:
    spend(tmp_path, spent)
    client = FakeClient()
    with pytest.raises(CostLimitReached):
        gateway(tmp_path, client).ask(request(), Answer)
    assert (client.counts, client.calls) == (counts, 0)


def test_a_text_of_a_hundred_thousand_tokens_is_too_long(tmp_path: Path) -> None:
    client = FakeClient(tokens=100_000)
    with pytest.raises(RequestTooLarge):
        gateway(tmp_path, client).ask(request(), Answer)
    assert client.calls == 0


def test_without_a_key_it_says_so(tmp_path: Path) -> None:
    with pytest.raises(AiNotConfigured):
        gateway(tmp_path, None).ask(request(), Answer)


def test_a_term_added_without_restarting_already_protects(tmp_path: Path) -> None:
    client = FakeClient()
    gate = gateway(tmp_path, client)
    write_config(tmp_path, sensitive_terms=["Azul"])
    with pytest.raises(SensitiveTermsFound):
        gate.ask(request("azul"), Answer)
    assert client.calls == 0


def test_the_block_is_saved_without_the_text_or_the_terms(tmp_path: Path) -> None:
    with pytest.raises(SensitiveTermsFound):
        gateway(tmp_path, FakeClient()).ask(request(f"en {SECRET}"), Answer)
    saved = (tmp_path / EVENTS_FILE).read_text(encoding="utf-8")
    assert json.loads(saved) == {
        "at": "2026-12-26T00:00:00Z",
        "event": "privacy_block",
        "task": "analysis",
        "terms_found": 1,
    }


def test_a_confirmed_term_is_sent(tmp_path: Path) -> None:
    client = FakeClient()
    gateway(tmp_path, client).ask(request(SECRET), Answer, confirmed_terms=[SECRET])
    assert client.calls == 1


@pytest.mark.parametrize(
    ("first", "first_cost"),
    [
        (LLMFailed("status_529", retryable=True), 0),
        (Reply("no es json", "end_turn", 50_000, 3_000), OK_COST),
        (Reply('{"text": "a', "max_tokens", 50_000, 3_000), OK_COST),
        (Reply("", "schema_enforcement_failed", 50_000, 3_000), OK_COST),
    ],
)
def test_it_tries_again_once_after_two_seconds(
    tmp_path: Path, first: Reply | LLMFailed, first_cost: float
) -> None:
    waits: list[float] = []
    client = FakeClient(first, OK)
    assert gateway(tmp_path, client, waits).ask(request(), Answer).text == "hola"
    assert waits == [2]
    assert costs(tmp_path) == [first_cost, OK_COST]


def test_after_the_second_failure_it_stops(tmp_path: Path) -> None:
    failure = LLMFailed("status_500", retryable=True)
    client = FakeClient(failure, failure, OK)
    with pytest.raises(LLMFailed):
        gateway(tmp_path, client).ask(request(), Answer)
    assert client.calls == 2


def test_the_second_try_also_respects_the_limit(tmp_path: Path) -> None:
    spend(tmp_path, 9.985)
    client = FakeClient(Reply("no", "end_turn", 50_000, 20_000), OK)
    with pytest.raises(CostLimitReached):
        gateway(tmp_path, client).ask(request(), Answer)
    assert client.calls == 1


def test_a_call_cut_halfway_counts_as_the_highest_cost(tmp_path: Path) -> None:
    client = FakeClient(LLMFailed("timeout", maybe_charged=True), OK)
    with pytest.raises(LLMFailed):
        gateway(tmp_path, client).ask(request(), Answer)
    assert client.calls == 1
    assert costs(tmp_path) == [HIGHEST_COST]


def test_a_refusal_is_charged_and_not_tried_again(tmp_path: Path) -> None:
    client = FakeClient(Reply("", "refusal", 50_000, 3_000), OK)
    with pytest.raises(AiRefused):
        gateway(tmp_path, client).ask(request(), Answer)
    assert client.calls == 1
    assert costs(tmp_path) == [OK_COST]


def fail_to_save(*_: object) -> None:
    raise EventLogNotWritable("no")


def test_if_the_cost_cannot_be_saved_nothing_is_paid(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(ai_gateway, "append_event", fail_to_save)
    client = FakeClient()
    with pytest.raises(EventLogNotWritable):
        gateway(tmp_path, client).ask(request(), Answer)
    assert client.calls == 0


def test_a_paid_call_that_could_not_be_saved_counts_as_the_highest_cost(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    class SaveFailsAfterCalling(FakeClient):
        def complete(
            self, request: AiRequest, output: type[BaseModel], timeout: float
        ) -> Reply:
            monkeypatch.setattr(ai_gateway, "append_event", fail_to_save)
            return super().complete(request, output, timeout)

    gate = gateway(tmp_path, SaveFailsAfterCalling())
    assert gate.ask(request(), Answer).text == "hola"
    assert gateway(tmp_path, FakeClient()).status().spent_eur == HIGHEST_COST


def test_closing_the_app_during_a_call_keeps_its_highest_cost(tmp_path: Path) -> None:
    class Closed(FakeClient):
        def complete(
            self, request: AiRequest, output: type[BaseModel], timeout: float
        ) -> Reply:
            raise KeyboardInterrupt

    with pytest.raises(KeyboardInterrupt):
        gateway(tmp_path, Closed()).ask(request(), Answer)
    assert gateway(tmp_path, FakeClient()).status().spent_eur == HIGHEST_COST


def test_a_stop_by_the_cost_limit_is_saved(tmp_path: Path) -> None:
    spend(tmp_path, 9.995)
    with pytest.raises(CostLimitReached):
        gateway(tmp_path, FakeClient()).ask(request(), Answer)
    saved = (tmp_path / EVENTS_FILE).read_text(encoding="utf-8").splitlines()
    assert json.loads(saved[-1]) == {
        "at": "2026-12-26T00:00:00Z",
        "event": "cost_block",
        "task": "analysis",
        "spent_eur": 9.995,
        "limit_eur": 10,
        "highest_cost_eur": HIGHEST_COST,
    }


def test_the_instructions_are_also_checked(tmp_path: Path) -> None:
    client = FakeClient()
    body = AiRequest(TASK, f"No repitas {SECRET}", [Source("cv", "limpio")])
    with pytest.raises(SensitiveTermsFound) as error:
        gateway(tmp_path, client).ask(body, Answer)
    assert error.value.findings[0].places[0].source == "instrucciones"
    assert client.counts == 0


def test_a_block_says_the_terms_even_if_it_cannot_be_saved(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(*_: object) -> None:
        raise EventLogNotWritable("no")

    monkeypatch.setattr(ai_gateway, "append_event", fail)
    with pytest.raises(SensitiveTermsFound):
        gateway(tmp_path, FakeClient()).ask(request(SECRET), Answer)


def test_turning_off_while_counting_stops_the_call(tmp_path: Path) -> None:
    class SlowCount(FakeClient):
        def count_tokens(
            self, request: AiRequest, output: type[BaseModel], timeout: float
        ) -> int:
            gate.set_enabled(False)
            return super().count_tokens(request, output, timeout)

    client = SlowCount()
    gate = gateway(tmp_path, client)
    with pytest.raises(AiDisabled):
        gate.ask(request(), Answer)
    assert client.calls == 0


def test_a_second_request_is_told_that_the_ai_is_busy(tmp_path: Path) -> None:
    class Nested(FakeClient):
        def complete(
            self, request: AiRequest, output: type[BaseModel], timeout: float
        ) -> Reply:
            with pytest.raises(AiBusy):
                gate.ask(request, output)
            return super().complete(request, output, timeout)

    client = Nested(OK, OK)
    gate = gateway(tmp_path, client)
    gate.ask(request(), Answer)
    gate.ask(request(), Answer)
    assert client.calls == 2


class Clock:
    def __init__(self) -> None:
        self.time = 0.0

    def __call__(self) -> float:
        return self.time

    def sleep(self, seconds: float) -> None:
        self.time += seconds


class TimedClient(FakeClient):
    def __init__(self, clock: Clock, seconds: float, *replies: Reply) -> None:
        super().__init__(*replies)
        self.clock = clock
        self.seconds = seconds

    def complete(
        self, request: AiRequest, output: type[BaseModel], timeout: float
    ) -> Reply:
        self.clock.sleep(self.seconds)
        return super().complete(request, output, timeout)


@pytest.mark.parametrize(("seconds", "calls"), [(30, 2), (84, 1)])
def test_the_time_limit_includes_the_second_try(
    tmp_path: Path, seconds: float, calls: int
) -> None:
    clock = Clock()
    bad = Reply("no", "end_turn", 50_000, 3_000)
    client = TimedClient(clock, seconds, bad, bad)
    gate = AiGateway(
        tmp_path, AiSwitch(tmp_path), client, lambda: NOW, clock.sleep, clock
    )
    with pytest.raises(LLMFailed):
        gate.ask(request(), Answer)
    assert client.calls == calls
    assert client.timeouts == [90, 90, 58, 58][: calls * 2]


def http_client(data_dir: Path, gate: AiGateway, body: AiRequest) -> TestClient:
    app = create_app(data_dir)

    @app.post("/test-only/ask")
    def ask() -> Answer:
        return gate.ask(body, Answer)

    return TestClient(app)


def test_the_response_says_which_terms_and_where(tmp_path: Path) -> None:
    script = f"## 7 Decisión de la caché\n\nEn {SECRET}.\n"
    body = AiRequest(TASK, "Resume", [Source("guion", script), Source("cv", SECRET)])
    client = FakeClient()
    response = http_client(tmp_path, gateway(tmp_path, client), body).post(
        "/test-only/ask"
    )
    assert response.status_code == 409
    assert response.json() == {
        "detail": "Sensitive terms found",
        "code": "sensitive_terms",
        "findings": [
            {
                "term": SECRET,
                "places": [
                    {
                        "source": "guion",
                        "piece": {"id": "7", "title": "Decisión de la caché"},
                    },
                    {"source": "cv", "piece": None},
                ],
            }
        ],
    }
    assert client.calls == 0


@pytest.mark.parametrize(
    ("prepare", "status", "code"),
    [
        (turn_off, 503, "ai_disabled"),
        (lambda d: spend(d, 10), 402, "cost_limit"),
        (lambda d: write_config(d, sensitive_terms=[]), 409, "no_sensitive_terms"),
    ],
)
def test_the_response_says_why_it_was_blocked(
    tmp_path: Path, prepare: Callable[[Path], None], status: int, code: str
) -> None:
    prepare(tmp_path)
    gate = gateway(tmp_path, FakeClient())
    response = http_client(tmp_path, gate, request()).post("/test-only/ask")
    assert (response.status_code, response.json()["code"]) == (status, code)


def test_the_spend_of_the_month_is_shown(tmp_path: Path) -> None:
    append_event(tmp_path, "ai_call", {"cost_eur": 5.5}, datetime.now(UTC))
    response = TestClient(create_app(tmp_path)).get("/api/gasto")
    assert response.json() == {
        "enabled": True,
        "allowed_by_config": True,
        "spent_eur": 5.5,
        "warning_eur": 5,
        "limit_eur": 10,
        "state": "warning",
    }


def test_the_switch_is_remembered_after_a_restart(tmp_path: Path) -> None:
    response = TestClient(create_app(tmp_path)).put("/api/ia", json={"enabled": False})
    assert response.json()["enabled"] is False
    restarted = TestClient(create_app(tmp_path))
    assert restarted.get("/api/gasto").json()["enabled"] is False
    assert restarted.put("/api/ia", json={"enabled": True}).json()["enabled"] is True


def test_the_switch_does_not_win_over_the_config(tmp_path: Path) -> None:
    write_config(tmp_path, ai_enabled=False)
    client = TestClient(create_app(tmp_path))
    response = client.put("/api/ia", json={"enabled": True})
    assert (response.status_code, response.json()["code"]) == (
        409,
        "ai_disabled_in_config",
    )
    assert client.get("/api/gasto").json()["allowed_by_config"] is False


def test_a_damaged_log_is_reported(tmp_path: Path) -> None:
    client = TestClient(create_app(tmp_path))
    damage_the_log(tmp_path)
    response = client.get("/api/gasto")
    assert (response.status_code, response.json()["code"]) == (500, "event_log")


@pytest.mark.parametrize(
    ("terms", "error"), [(["Azul"], SensitiveTermsFound), ([], NoSensitiveTerms)]
)
def test_terms_changed_while_counting_stop_the_call(
    tmp_path: Path, terms: list[str], error: type[Exception]
) -> None:
    class ClientWithChange(FakeClient):
        def count_tokens(
            self, request: AiRequest, output: type[BaseModel], timeout: float
        ) -> int:
            write_config(tmp_path, sensitive_terms=terms)
            return super().count_tokens(request, output, timeout)

    client = ClientWithChange()
    with pytest.raises(error):
        gateway(tmp_path, client).ask(request("soy de Azul"), Answer)
    assert client.calls == 0
    assert [event.event for event in read_events(tmp_path)] == ["privacy_block"]
