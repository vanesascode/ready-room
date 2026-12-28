import json
import os
from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path

import pytest

from server.events.event_log import (
    EVENTS_FILE,
    EventLogNotWritable,
    EventLogUnreadable,
    append_event,
    read_events,
)

NOW = datetime(2026, 12, 26, 10, 0, tzinfo=UTC)


def test_without_a_file_there_are_no_events(tmp_path: Path) -> None:
    assert read_events(tmp_path) == []


def test_events_are_added_after_the_earlier_ones(tmp_path: Path) -> None:
    append_event(tmp_path, "note", {"pieces": 2}, NOW)
    before = (tmp_path / EVENTS_FILE).read_bytes()
    append_event(tmp_path, "kill_switch", {"enabled": False}, NOW)
    content = (tmp_path / EVENTS_FILE).read_bytes()
    assert content.startswith(before)
    assert [json.loads(line) for line in content.splitlines()] == [
        {"pieces": 2, "at": "2026-12-26T10:00:00Z", "event": "note"},
        {"enabled": False, "at": "2026-12-26T10:00:00Z", "event": "kill_switch"},
    ]
    assert [event.event for event in read_events(tmp_path)] == ["note", "kill_switch"]


def test_the_date_is_saved_in_utc(tmp_path: Path) -> None:
    madrid = timezone(timedelta(hours=1))
    append_event(tmp_path, "note", {}, datetime(2027, 1, 1, 0, 30, tzinfo=madrid))
    assert read_events(tmp_path)[0].at == datetime(2026, 12, 31, 23, 30, tzinfo=UTC)


def test_a_last_line_without_line_break_is_not_joined(tmp_path: Path) -> None:
    path = tmp_path / EVENTS_FILE
    path.write_bytes(b'{"at": "2026-12-26T09:00:00Z", "event": "note"}')
    append_event(tmp_path, "note", {}, NOW)
    assert len(read_events(tmp_path)) == 2


@pytest.mark.parametrize(
    "line",
    [
        '{"at": "2026-12-26T10:00:00Z", "event": "ai_c',
        '["note"]',
        '{"event": "note"}',
        '{"at": "2026-12-26T10:00:00", "event": "note"}',
        '{"at": "2026-12-26T10:00:00Z", "event": "ai_call"}',
        '{"at": "2026-12-26T10:00:00Z", "event": "ai_call", "cost_eur": -1}',
        '{"at": "2026-12-26T10:00:00Z", "event": "ai_call", "cost_eur": NaN}',
        '{"at": "2026-12-26T10:00:00Z", "event": "ai_call", "cost_eur": "1"}',
        '{"at": "2026-12-26T10:00:00Z", "event": "kill_switch"}',
    ],
)
def test_a_damaged_line_is_reported_by_its_number(tmp_path: Path, line: str) -> None:
    append_event(tmp_path, "note", {}, NOW)
    with (tmp_path / EVENTS_FILE).open("a", encoding="utf-8") as file:
        file.write(line + "\n")
    with pytest.raises(EventLogUnreadable, match="line 2"):
        read_events(tmp_path)


def test_a_failed_writing_leaves_the_file_as_it_was(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    append_event(tmp_path, "note", {}, NOW)
    before = (tmp_path / EVENTS_FILE).read_bytes()

    def disk_error(_: int) -> None:
        raise OSError("disk full")

    with monkeypatch.context() as patch:
        patch.setattr(os, "fsync", disk_error)
        with pytest.raises(EventLogNotWritable):
            append_event(tmp_path, "note", {}, NOW)
    assert (tmp_path / EVENTS_FILE).read_bytes() == before
    append_event(tmp_path, "note", {}, NOW)
    assert len(read_events(tmp_path)) == 2


def test_a_file_that_cannot_be_opened_is_reported(tmp_path: Path) -> None:
    (tmp_path / EVENTS_FILE).mkdir()
    with pytest.raises(EventLogUnreadable):
        read_events(tmp_path)
    with pytest.raises(EventLogNotWritable):
        append_event(tmp_path, "note", {}, NOW)
