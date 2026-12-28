import logging
import threading
import time
from collections.abc import Callable, Collection, Mapping
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from pydantic import BaseModel, ValidationError

from server.ai.cost_guard import (
    LONG_PROMPT_TOKENS,
    CostLimitReached,
    SpendState,
    cost_of,
    ensure_within_limit,
    month_spend,
    spend_state,
)
from server.ai.llm_client import AiRequest, LLMClient, LLMFailed
from server.ai.privacy_filter import (
    NoSensitiveTerms,
    SensitiveTermsFound,
    Source,
    ensure_nothing_sensitive,
)
from server.ai.switch import AiSwitch
from server.app_config import AppConfig, load_app_config
from server.events.event_log import (
    AI_CALL,
    AI_CALL_STARTED,
    Event,
    EventLogNotWritable,
    append_event,
    read_events,
)

PRIVACY_BLOCK = "privacy_block"
COST_BLOCK = "cost_block"
RETRY_WAIT_SECONDS = 2
SHORTEST_CALL_SECONDS = 5

_logger = logging.getLogger(__name__)


class AiBusy(Exception):
    pass


class AiDisabled(Exception):
    pass


class AiNotConfigured(Exception):
    pass


class RequestTooLarge(Exception):
    pass


class AiRefused(Exception):
    pass


def _utc_now() -> datetime:
    return datetime.now(UTC)


@dataclass(frozen=True)
class AiStatus:
    enabled: bool
    allowed_by_config: bool
    spent_eur: float
    warning_eur: float
    limit_eur: float
    state: SpendState


class AiGateway:
    def __init__(
        self,
        data_dir: Path,
        switch: AiSwitch,
        client: LLMClient | None,
        now: Callable[[], datetime] = _utc_now,
        sleep: Callable[[float], None] = time.sleep,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._data_dir = data_dir
        self._switch = switch
        self._client = client
        self._now = now
        self._sleep = sleep
        self._clock = clock
        self._one_call_at_a_time = threading.Lock()

    def status(self) -> AiStatus:
        config = load_app_config(self._data_dir)
        events = read_events(self._data_dir)
        spent = month_spend(events, self._now())
        return AiStatus(
            enabled=self._switch.is_enabled(config, events),
            allowed_by_config=config.ai_enabled,
            spent_eur=spent,
            warning_eur=config.cost_warning_eur,
            limit_eur=config.cost_limit_eur,
            state=spend_state(spent, config),
        )

    def set_enabled(self, enabled: bool) -> None:
        config = load_app_config(self._data_dir)
        self._switch.set_enabled(config, enabled, self._now())

    def ask[T: BaseModel](
        self, request: AiRequest, output: type[T], confirmed_terms: Collection[str] = ()
    ) -> T:
        if not self._one_call_at_a_time.acquire(blocking=False):
            raise AiBusy("The AI is already answering another request")
        try:
            return self._ask(request, output, confirmed_terms)
        finally:
            self._one_call_at_a_time.release()

    def _ask[T: BaseModel](
        self, request: AiRequest, output: type[T], confirmed_terms: Collection[str]
    ) -> T:
        deadline = self._clock() + request.task.timeout_seconds
        try:
            return self._attempt(request, output, confirmed_terms, deadline)
        except LLMFailed as error:
            time_after_wait = deadline - self._clock() - RETRY_WAIT_SECONDS
            if not error.retryable or time_after_wait < SHORTEST_CALL_SECONDS:
                raise
        self._sleep(RETRY_WAIT_SECONDS)
        return self._attempt(request, output, confirmed_terms, deadline)

    def _attempt[T: BaseModel](
        self,
        request: AiRequest,
        output: type[T],
        confirmed_terms: Collection[str],
        deadline: float,
    ) -> T:
        config, events = self._read_if_enabled()
        if self._client is None:
            raise AiNotConfigured("ANTHROPIC_API_KEY is missing")
        self._check_privacy(request, config.sensitive_terms, confirmed_terms)
        self._check_limit(request, events, 0, config)
        input_tokens = self._client.count_tokens(
            request, output, self._time_left(deadline)
        )
        if input_tokens >= LONG_PROMPT_TOKENS:
            raise RequestTooLarge("The texts are too long for the AI")
        task = request.task
        highest_cost = cost_of(task.model, input_tokens, task.max_output_tokens)
        config, events = self._read_if_enabled()
        self._check_privacy(request, config.sensitive_terms, confirmed_terms)
        self._check_limit(request, events, highest_cost, config)
        timeout = self._time_left(deadline)
        return self._call(self._client, request, output, highest_cost, timeout)

    def _read_if_enabled(self) -> tuple[AppConfig, list[Event]]:
        config = load_app_config(self._data_dir)
        events = read_events(self._data_dir)
        if not self._switch.is_enabled(config, events):
            raise AiDisabled("The AI is turned off")
        return config, events

    def _time_left(self, deadline: float) -> float:
        time_left = deadline - self._clock()
        if time_left < SHORTEST_CALL_SECONDS:
            raise LLMFailed("timeout")
        return time_left

    def _check_privacy(
        self, request: AiRequest, terms: list[str], confirmed_terms: Collection[str]
    ) -> None:
        everything = [*request.sources, Source("instrucciones", request.instructions)]
        try:
            ensure_nothing_sensitive(terms, everything, confirmed_terms)
        except NoSensitiveTerms:
            self._log_block(PRIVACY_BLOCK, request, {"terms_found": 0})
            raise
        except SensitiveTermsFound as error:
            terms_found = {"terms_found": len(error.findings)}
            self._log_block(PRIVACY_BLOCK, request, terms_found)
            raise

    def _check_limit(
        self,
        request: AiRequest,
        events: list[Event],
        highest_cost: float,
        config: AppConfig,
    ) -> None:
        spent = month_spend(events, self._now())
        try:
            ensure_within_limit(spent, highest_cost, config)
        except CostLimitReached:
            details = {
                "spent_eur": spent,
                "limit_eur": config.cost_limit_eur,
                "highest_cost_eur": highest_cost,
            }
            self._log_block(COST_BLOCK, request, details)
            raise

    def _log_block(
        self, event: str, request: AiRequest, details: Mapping[str, float]
    ) -> None:
        saved = {"task": request.task.name, **details}
        try:
            append_event(self._data_dir, event, saved, self._now())
        except EventLogNotWritable:
            _logger.error("A %s could not be saved", event)

    def _call[T: BaseModel](
        self,
        client: LLMClient,
        request: AiRequest,
        output: type[T],
        highest_cost: float,
        timeout: float,
    ) -> T:
        call_id = uuid4().hex
        reservation = {
            "call_id": call_id,
            "task": request.task.name,
            "model": request.task.model,
            "cost_eur": highest_cost,
        }
        append_event(self._data_dir, AI_CALL_STARTED, reservation, self._now())
        started = self._clock()
        try:
            reply = client.complete(request, output, timeout)
        except LLMFailed as error:
            cost = highest_cost if error.maybe_charged else 0
            self._log_call(call_id, request, started, cost, error.reason)
            raise
        cost = cost_of(request.task.model, reply.input_tokens, reply.output_tokens)
        result: T | None = None
        if reply.stop_reason == "end_turn":
            try:
                result = output.model_validate_json(reply.text)
            except ValidationError:
                result = None
        refused = reply.stop_reason == "refusal"
        outcome = "refused" if refused else "invalid" if result is None else "ok"
        tokens = {
            "input_tokens": reply.input_tokens,
            "output_tokens": reply.output_tokens,
        }
        self._log_call(call_id, request, started, cost, outcome, tokens)
        if refused:
            raise AiRefused("The AI declined to answer")
        if result is None:
            raise LLMFailed("invalid_answer", retryable=True)
        return result

    def _log_call(
        self,
        call_id: str,
        request: AiRequest,
        started: float,
        cost: float,
        outcome: str,
        tokens: dict[str, int] | None = None,
    ) -> None:
        details = {
            "call_id": call_id,
            "task": request.task.name,
            "model": request.task.model,
            "cost_eur": cost,
            "outcome": outcome,
            "duration_ms": round((self._clock() - started) * 1000),
            **(tokens or {}),
        }
        try:
            append_event(self._data_dir, AI_CALL, details, self._now())
        except EventLogNotWritable:
            _logger.error("An AI call of %.6f EUR could not be saved", cost)
