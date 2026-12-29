import json
from pathlib import Path

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"
# Single source of truth, also read by web/vite.config.ts for its proxy.
SERVER_ADDRESS_FILE = Path(__file__).resolve().parents[3] / "server-address.json"
_address = json.loads(SERVER_ADDRESS_FILE.read_text(encoding="utf-8"))
HOST: str = _address["apiHost"]
PORT: int = _address["apiPort"]


class ConfigError(Exception):
    pass


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE, env_file_encoding="utf-8", extra="ignore"
    )

    data_dir: Path | None = None
    anthropic_api_key: SecretStr | None = None

    @field_validator("data_dir", "anthropic_api_key", mode="before")
    @classmethod
    def blank_is_missing(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            return None
        return value


def load_data_dir() -> Path:
    data_dir = Settings().data_dir
    if data_dir is None:
        raise ConfigError(
            "DATA_DIR is missing: set the data folder (outside the repo, where the "
            "script, CV and config live) in server/.env or as an environment variable."
        )
    if not data_dir.is_absolute():
        raise ConfigError(f"DATA_DIR must be an absolute path, got: {data_dir}")
    if not data_dir.exists():
        raise ConfigError(
            f"DATA_DIR points to a folder that does not exist: {data_dir}"
        )
    if not data_dir.is_dir():
        raise ConfigError(f"DATA_DIR points to a file, not a folder: {data_dir}")
    return data_dir


def load_api_key() -> SecretStr | None:
    return Settings().anthropic_api_key
