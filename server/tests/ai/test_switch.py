import threading
from datetime import UTC, datetime
from pathlib import Path

import pytest

from server.ai import switch as ai_switch
from server.ai.switch import AiSwitch, DisabledInConfig
from server.app_config import AppConfig
from server.events.event_log import (
    EVENTS_FILE,
    EventLogNotWritable,
    append_event,
    read_events,
)

NOW = datetime(2026, 12, 26, tzinfo=UTC)
CONFIG = AppConfig()


def test_the_ai_is_on_until_someone_turns_it_off(tmp_path: Path) -> None:
    assert AiSwitch(tmp_path).is_enabled(CONFIG, []) is True


def test_the_last_change_is_remembered_after_a_restart(tmp_path: Path) -> None:
    AiSwitch(tmp_path).set_enabled(CONFIG, False, NOW)
    assert AiSwitch(tmp_path).is_enabled(CONFIG, read_events(tmp_path)) is False
    AiSwitch(tmp_path).set_enabled(CONFIG, True, NOW)
    assert AiSwitch(tmp_path).is_enabled(CONFIG, read_events(tmp_path)) is True


def test_the_button_cannot_turn_on_what_the_config_turns_off(tmp_path: Path) -> None:
    config = AppConfig(ai_enabled=False)
    switch = AiSwitch(tmp_path)
    with pytest.raises(DisabledInConfig):
        switch.set_enabled(config, True, NOW)
    assert read_events(tmp_path) == []
    assert switch.is_enabled(config, []) is False


def test_turning_off_works_even_if_it_cannot_be_saved(tmp_path: Path) -> None:
    blocker = tmp_path / EVENTS_FILE
    blocker.mkdir()
    switch = AiSwitch(tmp_path)
    with pytest.raises(EventLogNotWritable):
        switch.set_enabled(CONFIG, False, NOW)
    assert switch.is_enabled(CONFIG, []) is False
    blocker.rmdir()
    switch.set_enabled(CONFIG, True, NOW)
    assert switch.is_enabled(CONFIG, read_events(tmp_path)) is True


def test_an_older_change_does_not_undo_a_newer_failed_turn_off(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    switch = AiSwitch(tmp_path)
    turned_on, finish = threading.Event(), threading.Event()

    def save(
        data_dir: Path, event: str, details: dict[str, object], now: datetime
    ) -> None:
        if details["enabled"] is False:
            raise EventLogNotWritable("disk full")
        append_event(data_dir, event, details, now)
        turned_on.set()
        finish.wait(5)

    def turn_off() -> None:
        with pytest.raises(EventLogNotWritable):
            switch.set_enabled(CONFIG, False, NOW)

    monkeypatch.setattr(ai_switch, "append_event", save)
    older = threading.Thread(target=switch.set_enabled, args=(CONFIG, True, NOW))
    newer = threading.Thread(target=turn_off)
    older.start()
    assert turned_on.wait(5)
    newer.start()
    newer.join(0.2)
    finish.set()
    older.join(5)
    newer.join(5)
    assert switch.is_enabled(CONFIG, read_events(tmp_path)) is False
