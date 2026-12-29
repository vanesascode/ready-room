from collections.abc import Iterator, Sequence
from contextlib import contextmanager
from dataclasses import dataclass
from typing import Literal, Protocol

import anthropic
from anthropic.types import MessageParam, OutputConfigParam
from pydantic import BaseModel, SecretStr

from server.ai.privacy_filter import Source


@dataclass(frozen=True)
class Task:
    name: str
    model: str
    effort: Literal["low", "medium", "high"]
    max_output_tokens: int
    timeout_seconds: float


# Cheapest model and lowest effort, only for testing. The one meant for real work is
# "claude-sonnet-5-6"; run evaluations before settling on a model (ADR-003).
ANALYSIS = Task("analysis", "claude-haiku-5-5", "low", 8_000, 90)
QUESTIONS = Task("questions", "claude-haiku-5-5", "low", 4_000, 15)


@dataclass(frozen=True)
class AiRequest:
    task: Task
    instructions: str
    sources: Sequence[Source]


@dataclass(frozen=True)
class Reply:
    text: str
    stop_reason: str | None
    input_tokens: int
    output_tokens: int


class LLMFailed(Exception):
    def __init__(
        self, reason: str, *, retryable: bool = False, maybe_charged: bool = False
    ) -> None:
        super().__init__(reason)
        self.reason = reason
        self.retryable = retryable
        self.maybe_charged = maybe_charged


class LLMClient(Protocol):
    def count_tokens(
        self, request: AiRequest, output: type[BaseModel], timeout: float
    ) -> int: ...

    def complete(
        self, request: AiRequest, output: type[BaseModel], timeout: float
    ) -> Reply: ...


def _failure(error: anthropic.APIError) -> LLMFailed:
    if isinstance(error, anthropic.APIStatusError):
        status = error.status_code
        return LLMFailed(f"status_{status}", retryable=status == 429 or status >= 500)
    if isinstance(error, anthropic.APITimeoutError):
        return LLMFailed("timeout", maybe_charged=True)
    return LLMFailed("connection", maybe_charged=True)


@contextmanager
def _failures() -> Iterator[None]:
    try:
        yield
    except anthropic.APIError as error:
        raise _failure(error) from None
    except (ValueError, TypeError, AttributeError):
        raise LLMFailed("damaged_response", maybe_charged=True) from None


def _messages(request: AiRequest) -> list[MessageParam]:
    content = "\n\n".join(
        f"<{source.name}>\n{source.text}\n</{source.name}>"
        for source in request.sources
    )
    return [{"role": "user", "content": content}]


def _output_config(task: Task, output: type[BaseModel]) -> OutputConfigParam:
    schema = anthropic.transform_schema(output)
    return {
        "effort": task.effort,
        "format": {"type": "json_schema", "schema": schema},
    }


class AnthropicClient:
    def __init__(self, api_key: SecretStr) -> None:
        self._client = anthropic.Anthropic(
            api_key=api_key.get_secret_value(), max_retries=0
        )

    def count_tokens(
        self, request: AiRequest, output: type[BaseModel], timeout: float
    ) -> int:
        with _failures():
            count = self._client.messages.count_tokens(
                model=request.task.model,
                system=request.instructions,
                messages=_messages(request),
                output_config=_output_config(request.task, output),
                timeout=timeout,
            )
            return int(count.input_tokens)

    def complete(
        self, request: AiRequest, output: type[BaseModel], timeout: float
    ) -> Reply:
        with _failures():
            message = self._client.messages.create(
                model=request.task.model,
                max_tokens=request.task.max_output_tokens,
                system=request.instructions,
                messages=_messages(request),
                output_config=_output_config(request.task, output),
                timeout=timeout,
            )
            text = "".join(
                block.text for block in message.content if block.type == "text"
            )
            return Reply(
                text,
                message.stop_reason,
                int(message.usage.input_tokens),
                int(message.usage.output_tokens),
            )
