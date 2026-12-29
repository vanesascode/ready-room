from dataclasses import asdict

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from server.ai.cost_guard import CostLimitReached, UnknownModelPrice
from server.ai.gateway import (
    AiBusy,
    AiDisabled,
    AiNotConfigured,
    AiRefused,
    RequestTooLarge,
)
from server.ai.llm_client import LLMFailed
from server.ai.privacy_filter import NoSensitiveTerms, SensitiveTermsFound
from server.ai.switch import DisabledInConfig
from server.config import ConfigError
from server.events.event_log import EventLogNotWritable, EventLogUnreadable

_RESPONSES: dict[type[Exception], tuple[int, str]] = {
    AiBusy: (503, "ai_busy"),
    AiDisabled: (503, "ai_disabled"),
    AiNotConfigured: (503, "ai_not_configured"),
    DisabledInConfig: (409, "ai_disabled_in_config"),
    NoSensitiveTerms: (409, "no_sensitive_terms"),
    SensitiveTermsFound: (409, "sensitive_terms"),
    RequestTooLarge: (413, "too_large"),
    CostLimitReached: (402, "cost_limit"),
    AiRefused: (502, "ai_refused"),
    LLMFailed: (502, "ai_failed"),
    UnknownModelPrice: (500, "unknown_price"),
    ConfigError: (500, "config_not_valid"),
    EventLogUnreadable: (500, "event_log"),
    EventLogNotWritable: (500, "event_log"),
}


def _respond(_: Request, error: Exception) -> JSONResponse:
    status, code = _RESPONSES[type(error)]
    body: dict[str, object] = {"detail": str(error), "code": code}
    if isinstance(error, SensitiveTermsFound):
        body["findings"] = [asdict(finding) for finding in error.findings]
    return JSONResponse(body, status_code=status)


def add_ai_error_handlers(app: FastAPI) -> None:
    for error_type in _RESPONSES:
        app.add_exception_handler(error_type, _respond)
