import threading
from collections.abc import Sequence
from datetime import datetime
from pathlib import Path

from server.app_config import AppConfig
from server.events.event_log import KILL_SWITCH, Event, append_event


class DisabledInConfig(Exception):
    pass


class AiSwitch:
    def __init__(self, data_dir: Path) -> None:
        self._data_dir = data_dir
        self._off_until_restart = False
        self._one_change_at_a_time = threading.Lock()

    def is_enabled(self, config: AppConfig, events: Sequence[Event]) -> bool:
        if self._off_until_restart or not config.ai_enabled:
            return False
        switches = [event.enabled for event in events if event.event == KILL_SWITCH]
        return not switches or switches[-1] is True

    def set_enabled(self, config: AppConfig, enabled: bool, now: datetime) -> None:
        if enabled and not config.ai_enabled:
            raise DisabledInConfig("The AI is turned off in config.json")
        with self._one_change_at_a_time:
            if not enabled:
                self._off_until_restart = True
            append_event(self._data_dir, KILL_SWITCH, {"enabled": enabled}, now)
            self._off_until_restart = False
