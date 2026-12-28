from dataclasses import dataclass
from pathlib import Path
from typing import Literal

from server.file_lock import lock_for
from server.interviews.script_store import (
    decode_text,
    locate,
    read_bytes,
    replace_text,
    revision_of,
)

ContextName = Literal["contexto", "cv", "oferta"]


@dataclass(frozen=True)
class ContextText:
    text: str
    revision: str


def read_context(data_dir: Path, interview_id: str, name: ContextName) -> ContextText:
    _, path = locate(data_dir, interview_id, f"{name}.md")
    with lock_for(path):
        content = read_bytes(path)
    return ContextText(decode_text(content), revision_of(content))


def save_context(
    data_dir: Path, interview_id: str, name: ContextName, text: str, revision: str
) -> ContextText:
    _, path = locate(data_dir, interview_id, f"{name}.md")
    content = replace_text(path, text, revision)
    return ContextText(decode_text(content), revision_of(content))
