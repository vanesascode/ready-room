from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path

import pytest

from server.ai.cost_guard import (
    CostLimitReached,
    UnknownModelPrice,
    cost_of,
    ensure_within_limit,
    month_spend,
    spend_state,
)
from server.app_config import AppConfig
from server.events.event_log import Event, append_event, read_events

NOW = datetime(2026, 12, 26, tzinfo=UTC)
CONFIG = AppConfig()


@pytest.mark.parametrize(
    ("model", "input_tokens", "output_tokens", "expected"),
    [
        ("claude-haiku-5-5", 50_000, 3_000, 0.0065),
        ("claude-haiku-5-5", 100_000, 0, 0.01),
        ("claude-haiku-5-5", 100_001, 0, 0.0500005),
        ("claude-sonnet-5-6", 50_000, 3_000, 0.13),
    ],
)
def test_the_cost_follows_the_price_of_each_model(
    model: str, input_tokens: int, output_tokens: int, expected: float
) -> None:
    assert cost_of(model, input_tokens, output_tokens) == pytest.approx(expected)


def test_a_model_without_a_known_price_is_rejected() -> None:
    with pytest.raises(UnknownModelPrice):
        cost_of("claude-unknown", 1, 1)


def test_only_the_calls_of_this_month_are_added(tmp_path: Path) -> None:
    for at, cost in [
        (datetime(2025, 12, 26, tzinfo=UTC), 8),
        (datetime(2026, 11, 30, 23, 59, tzinfo=UTC), 4),
        (datetime(2026, 12, 1, tzinfo=UTC), 0.1),
        (NOW, 0.2),
    ]:
        append_event(tmp_path, "ai_call", {"cost_eur": cost}, at)
    append_event(tmp_path, "note", {"cost_eur": 5}, NOW)
    events = read_events(tmp_path)
    assert month_spend(events, NOW) == 0.3
    assert month_spend(events, datetime(2027, 1, 1, tzinfo=UTC)) == 0


def test_a_started_call_counts_until_its_real_cost_arrives(tmp_path: Path) -> None:
    last_night = datetime(2026, 12, 31, 23, 59, tzinfo=UTC)
    new_year = datetime(2027, 1, 1, tzinfo=UTC)
    for call_id in ("cut", "finished"):
        details = {"call_id": call_id, "cost_eur": 0.5}
        append_event(tmp_path, "ai_call_started", details, last_night)
    append_event(
        tmp_path, "ai_call", {"call_id": "finished", "cost_eur": 0.1}, new_year
    )
    events = read_events(tmp_path)
    assert month_spend(events, last_night) == 0.5
    assert month_spend(events, new_year) == 0.1


@pytest.mark.parametrize(
    ("spent", "state"),
    [
        (0, "normal"),
        (4.99, "normal"),
        (5, "warning"),
        (9.99, "warning"),
        (10, "blocked"),
        (12, "blocked"),
    ],
)
def test_it_warns_at_five_euros_and_blocks_at_ten(spent: float, state: str) -> None:
    assert spend_state(spent, CONFIG) == state


@pytest.mark.parametrize(
    ("spent", "highest_cost"), [(10, 0), (9.99, 0.02), (0, 10.01), (12, 0)]
)
def test_a_call_that_could_pass_the_limit_is_stopped(
    spent: float, highest_cost: float
) -> None:
    with pytest.raises(CostLimitReached):
        ensure_within_limit(spent, highest_cost, CONFIG)


def test_a_call_that_fits_is_allowed_and_a_higher_limit_unblocks() -> None:
    ensure_within_limit(9.99, 0.01, CONFIG)
    ensure_within_limit(10, 0.1, AppConfig(cost_limit_eur=20))


def test_a_line_with_another_time_zone_counts_in_its_utc_month() -> None:
    new_york = timezone(timedelta(hours=-5))
    at = datetime(2026, 12, 31, 19, 30, tzinfo=new_york)
    events = [Event(at=at, event="ai_call", cost_eur=1)]
    assert month_spend(events, datetime(2027, 1, 1, 1, tzinfo=UTC)) == 1
    assert month_spend(events, NOW) == 0
