import json
import os
from collections.abc import Mapping
from datetime import UTC, datetime
from io import FileIO
from pathlib import Path
from typing import Self

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    ValidationError,
    model_validator,
)

from server.file_lock import lock_for

EVENTS_FILE = "eventos.jsonl"
AI_CALL = "ai_call"
AI_CALL_STARTED = "ai_call_started"
KILL_SWITCH = "kill_switch"
BACKUP_CREATED = "backup_created"


class EventLogUnreadable(Exception):
    pass


class EventLogNotWritable(Exception):
    pass


class Event(BaseModel):
    model_config = ConfigDict(strict=True, extra="allow", frozen=True)

    at: AwareDatetime
    event: str
    call_id: str | None = None
    cost_eur: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    enabled: bool | None = None

    @model_validator(mode="after")
    def has_what_the_limits_need(self) -> Self:
        if self.event in (AI_CALL, AI_CALL_STARTED) and self.cost_eur is None:
            raise ValueError(f"{self.event} needs cost_eur")
        if self.event == AI_CALL_STARTED and self.call_id is None:
            raise ValueError("ai_call_started needs call_id")
        if self.event == KILL_SWITCH and self.enabled is None:
            raise ValueError("kill_switch needs enabled")
        return self


def _write_line(file: FileIO, line: bytes, size: int) -> None:
    content = line + b"\n"
    if size > 0:
        file.seek(-1, os.SEEK_END)
        if file.read(1) != b"\n":
            content = b"\n" + content
    if file.write(content) != len(content):
        raise OSError("The line was cut")
    os.fsync(file.fileno())


def append_event(
    data_dir: Path, event: str, details: Mapping[str, object], now: datetime
) -> None:
    at = now.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    line = json.dumps({**details, "at": at, "event": event}, ensure_ascii=False)
    Event.model_validate_json(line)
    path = (data_dir / EVENTS_FILE).resolve()
    try:
        with lock_for(path), path.open("a+b", buffering=0) as file:
            size = file.seek(0, os.SEEK_END)
            try:
                _write_line(file, line.encode("utf-8"), size)
            except OSError:
                file.truncate(size)
                raise
    except OSError:
        raise EventLogNotWritable(f"{EVENTS_FILE} could not be written") from None


def read_events(data_dir: Path) -> list[Event]:
    path = (data_dir / EVENTS_FILE).resolve()
    try:
        with lock_for(path):
            content = path.read_bytes()
    except FileNotFoundError:
        return []
    except OSError:
        raise EventLogUnreadable(f"{EVENTS_FILE} could not be read") from None
    events: list[Event] = []
    for number, line in enumerate(content.split(b"\n"), start=1):
        if not line.strip():
            continue
        try:
            events.append(Event.model_validate_json(line))
        except ValidationError:
            raise EventLogUnreadable(
                f"{EVENTS_FILE} is not valid (line {number})"
            ) from None
    return events
