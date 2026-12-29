import math
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

from server.app_config import AppConfig
from server.events.event_log import AI_CALL, AI_CALL_STARTED, Event

SpendState = Literal["normal", "warning", "blocked"]

LONG_PROMPT_TOKENS = 100_000


@dataclass(frozen=True)
class Price:
    input: float
    output: float


# Dollars per million tokens (platform.claude.com, 2026-12-25), counted as euros.
_PRICES = {
    "claude-haiku-5-5": Price(0.10, 0.50),
    "claude-sonnet-5-6": Price(2, 10),
}
_LONG_PROMPT_PRICES = {"claude-haiku-5-5": Price(0.50, 2.50)}


class UnknownModelPrice(Exception):
    pass


class CostLimitReached(Exception):
    pass


def cost_of(model: str, input_tokens: int, output_tokens: int) -> float:
    price = _PRICES.get(model)
    if price is None:
        raise UnknownModelPrice(f"There is no known price for {model}")
    if input_tokens > LONG_PROMPT_TOKENS:
        price = _LONG_PROMPT_PRICES.get(model, price)
    return (input_tokens * price.input + output_tokens * price.output) / 1_000_000


def _utc_month(moment: datetime) -> tuple[int, int]:
    utc = moment.astimezone(UTC)
    return utc.year, utc.month


def month_spend(events: Sequence[Event], now: datetime) -> float:
    finished = {event.call_id for event in events if event.event == AI_CALL}
    costs = [
        event.cost_eur or 0
        for event in events
        if (
            event.event == AI_CALL
            or (event.event == AI_CALL_STARTED and event.call_id not in finished)
        )
        and _utc_month(event.at) == _utc_month(now)
    ]
    return round(math.fsum(costs), 6)


def spend_state(spent: float, config: AppConfig) -> SpendState:
    if spent >= config.cost_limit_eur:
        return "blocked"
    if spent >= config.cost_warning_eur:
        return "warning"
    return "normal"


def ensure_within_limit(spent: float, highest_cost: float, config: AppConfig) -> None:
    limit = config.cost_limit_eur
    if spent >= limit or round(spent + highest_cost, 6) > limit:
        raise CostLimitReached("The monthly cost limit does not allow this call")
