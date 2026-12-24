import json
from pathlib import Path
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

from server.config import ConfigError

CONFIG_FILE = "config.json"

SensitiveTerm = Annotated[str, Field(pattern=r"\S")]
Euros = Annotated[float, Field(ge=0, allow_inf_nan=False)]


class AppConfig(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

    sensitive_terms: list[SensitiveTerm] = []
    ai_enabled: bool = True
    cost_warning_eur: Euros = 5
    cost_limit_eur: Euros = 10

    @model_validator(mode="after")
    def warning_comes_before_limit(self) -> "AppConfig":
        if self.cost_warning_eur > self.cost_limit_eur:
            raise ValueError("cost_warning_eur is greater than cost_limit_eur")
        return self


def _explain(error: ValidationError) -> str:
    problems: list[str] = []
    for detail in error.errors(include_input=False, include_url=False):
        if detail["type"] == "extra_forbidden":
            names = ", ".join(AppConfig.model_fields)
            problems.append(f"there is an unknown setting (valid ones: {names})")
            continue
        name = detail["loc"][0] if detail["loc"] else ""
        items = [part + 1 for part in detail["loc"] if isinstance(part, int)]
        position = f" (item {items[0]})" if items else ""
        message = detail["msg"].removeprefix("Value error, ")
        if detail["type"] == "string_pattern_mismatch":
            message = "the text is blank"
        problems.append(f"{name}{position}: {message}" if name else message)
    return "; ".join(problems)


def _without_repeats(pairs: list[tuple[str, object]]) -> dict[str, object]:
    settings = dict(pairs)
    if len(settings) != len(pairs):
        raise ConfigError(f"{CONFIG_FILE} is not valid: a setting is repeated")
    return settings


def load_app_config(data_dir: Path) -> AppConfig:
    path = data_dir / CONFIG_FILE
    try:
        if not path.exists():
            defaults = json.dumps(AppConfig().model_dump(), indent=2) + "\n"
            with path.open("x", encoding="utf-8", newline="\n") as file:
                file.write(defaults)
        content = path.read_text(encoding="utf-8-sig")
    except OSError:
        raise ConfigError(f"{CONFIG_FILE} could not be read or created") from None
    except UnicodeDecodeError:
        raise ConfigError(f"{CONFIG_FILE} is not valid UTF-8") from None
    try:
        return AppConfig.model_validate(
            json.loads(content, object_pairs_hook=_without_repeats)
        )
    except json.JSONDecodeError as error:
        raise ConfigError(
            f"{CONFIG_FILE} is not valid JSON: {error.msg} "
            f"(line {error.lineno}, column {error.colno})"
        ) from None
    except ValidationError as error:
        raise ConfigError(f"{CONFIG_FILE} is not valid: {_explain(error)}") from None
