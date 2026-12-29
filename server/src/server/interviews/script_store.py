import contextlib
import errno
import hashlib
import logging
import os
import re
import tempfile
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path

from server.events.event_log import (
    BACKUP_CREATED,
    EventLogNotWritable,
    append_event,
)
from server.file_lock import lock_for
from server.interview_id import INTERVIEW_ID_PATTERN

SCRIPT_FILE = "guion.md"
UNTITLED = "Sin título"
BACKUP_FOLDER = "backups"
BACKUP_INTERVAL = timedelta(minutes=5)
MAX_BACKUPS = 200
_BACKUP_NAME = re.compile(r"guion-(\d{4}-\d{2}-\d{2}-\d{6})\.md")
_BACKUP_STAMP = "%Y-%m-%d-%H%M%S"

_PIECE_HEADING = re.compile(r"## ([0-9]+)(?:[ \t]+(.*?))?[ \t]*")
_CLOSING_HASHES = re.compile(r"(?:^|[ \t]+)#+[ \t]*$")
_ESCAPE = re.compile(r"\\([!-/:-@\[-`{-~])")
_ENTITIES = (("&lt;", "<"), ("&gt;", ">"), ("&amp;", "&"))
_FENCE = re.compile(r" {0,3}(`{3,}|~{3,})(.*)")
_INTERVIEW_ID = re.compile(INTERVIEW_ID_PATTERN)

_logger = logging.getLogger(__name__)


class InterviewNotFound(Exception):
    pass


class ScriptUnreadable(Exception):
    pass


class RevisionConflict(Exception):
    pass


class InvalidScriptText(Exception):
    pass


class ScriptNotWritable(Exception):
    pass


class DiskFull(ScriptNotWritable):
    pass


@dataclass(frozen=True)
class Piece:
    id: str
    title: str


@dataclass(frozen=True)
class Script:
    markdown: str
    pieces: list[Piece]
    revision: str


def _opens_code_block(fence: re.Match[str]) -> bool:
    marker, info = fence.groups()
    return not (marker[0] == "`" and "`" in info)


def _closes_code_block(fence: re.Match[str], opening: str) -> bool:
    marker, info = fence.groups()
    return marker[0] == opening[0] and len(marker) >= len(opening) and not info.strip()


def split_pieces(markdown: str) -> list[tuple[Piece | None, str]]:
    sections: list[tuple[Piece | None, list[str]]] = [(None, [])]
    opening: str | None = None
    for line in markdown.split("\n"):
        fence = _FENCE.fullmatch(line)
        if opening is not None:
            if fence and _closes_code_block(fence, opening):
                opening = None
        elif fence and _opens_code_block(fence):
            opening = fence.group(1)
        else:
            heading = _PIECE_HEADING.fullmatch(line)
            if heading:
                title = _CLOSING_HASHES.sub("", heading.group(2) or "").strip()
                title = _ESCAPE.sub(r"\1", title)
                for entity, char in _ENTITIES:
                    title = title.replace(entity, char)
                sections.append((Piece(heading.group(1), title or UNTITLED), []))
        sections[-1][1].append(line)
    return [(piece, "\n".join(lines)) for piece, lines in sections]


def derive_pieces(markdown: str) -> list[Piece]:
    return [piece for piece, _ in split_pieces(markdown) if piece is not None]


def revision_of(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def locate(
    data_dir: Path, interview_id: str, file_name: str = SCRIPT_FILE
) -> tuple[Path, Path]:
    if not _INTERVIEW_ID.fullmatch(interview_id):
        raise InterviewNotFound(interview_id)
    root = data_dir.resolve()
    folder = (data_dir / interview_id).resolve()
    if not folder.is_dir() or not folder.is_relative_to(root):
        raise InterviewNotFound(interview_id)
    path = (folder / file_name).resolve()
    if not path.is_relative_to(root):
        raise InterviewNotFound(interview_id)
    return folder, path


def _has_script(data_dir: Path, name: str) -> bool:
    try:
        _, path = locate(data_dir, name)
    except InterviewNotFound:
        return False
    return path.is_file()


def list_interviews(data_dir: Path) -> list[str]:
    names = [entry.name for entry in data_dir.iterdir()]
    return sorted(
        (name for name in names if _has_script(data_dir, name)), key=str.casefold
    )


def read_bytes(path: Path) -> bytes:
    if not path.exists():
        return b""
    if not path.is_file():
        raise ScriptUnreadable("Script path is not a file")
    try:
        return path.read_bytes()
    except OSError:
        raise ScriptUnreadable("Script file could not be read") from None


def _one_newline_style(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n")


def decode_text(content: bytes) -> str:
    try:
        return _one_newline_style(content.decode("utf-8-sig"))
    except UnicodeDecodeError:
        raise ScriptUnreadable("Script file is not valid UTF-8") from None


def _build_script(content: bytes) -> Script:
    markdown = decode_text(content)
    return Script(markdown, derive_pieces(markdown), revision_of(content))


def read_script(data_dir: Path, interview_id: str) -> Script:
    _, path = locate(data_dir, interview_id)
    with lock_for(path):
        content = read_bytes(path)
    return _build_script(content)


def _backup_time(name: str) -> datetime | None:
    match = _BACKUP_NAME.fullmatch(name)
    if match is None:
        return None
    try:
        return datetime.strptime(match.group(1), _BACKUP_STAMP)
    except ValueError:
        return None


def _backup_names(folder: Path) -> list[str]:
    if not folder.is_dir():
        return []
    return sorted(
        entry.name
        for entry in folder.iterdir()
        if _backup_time(entry.name) is not None and entry.is_file()
    )


def _back_up(
    script_folder: Path, content: bytes, now: datetime, force: bool = False
) -> str | None:
    folder = script_folder / BACKUP_FOLDER
    names = _backup_names(folder)
    if names and not force:
        last = _backup_time(names[-1])
        if last is not None and abs(now - last) < BACKUP_INTERVAL:
            return None
    folder.mkdir(exist_ok=True)
    backup = f"guion-{now.strftime(_BACKUP_STAMP)}.md"
    (folder / backup).write_bytes(content)
    for name in _backup_names(folder)[:-MAX_BACKUPS]:
        with contextlib.suppress(OSError):
            (folder / name).unlink()
    return backup


def _record_backup(
    data_dir: Path, interview_id: str, backup: str, now: datetime
) -> None:
    details = {"interview": interview_id, "file": backup}
    try:
        append_event(data_dir, BACKUP_CREATED, details, now)
    except EventLogNotWritable:
        _logger.error("A %s could not be saved", BACKUP_CREATED)


def _write_atomically(path: Path, content: bytes) -> None:
    handle, temp_name = tempfile.mkstemp(
        dir=path.parent, prefix=".guion-", suffix=".tmp"
    )
    temp = Path(temp_name)
    try:
        with os.fdopen(handle, "wb") as temp_file:
            temp_file.write(content)
            temp_file.flush()
            os.fsync(temp_file.fileno())
        os.replace(temp, path)
    except BaseException:
        temp.unlink(missing_ok=True)
        raise


def replace_text(
    path: Path,
    text: str,
    revision: str,
    before_write: Callable[[bytes], None] | None = None,
) -> bytes:
    try:
        content = _one_newline_style(text).encode("utf-8")
    except UnicodeEncodeError:
        raise InvalidScriptText("Script text is not valid Unicode") from None
    with lock_for(path):
        current = read_bytes(path)
        if content == current:
            return current
        if revision != revision_of(current):
            raise RevisionConflict(path.name)
        try:
            if current and before_write is not None:
                before_write(current)
            _write_atomically(path, content)
        except OSError as error:
            if error.errno == errno.ENOSPC:
                raise DiskFull("Disk is full") from None
            raise ScriptNotWritable("Script could not be written") from None
    return content


def save_script(
    data_dir: Path,
    interview_id: str,
    markdown: str,
    revision: str,
    now: Callable[[], datetime] = datetime.now,
    force_backup: bool = False,
) -> Script:
    folder, path = locate(data_dir, interview_id)
    text = _one_newline_style(markdown)
    if text and not text.endswith("\n"):
        text += "\n"

    def back_up(current: bytes) -> None:
        at = now()
        backup = _back_up(folder, current, at, force_backup)
        if backup is not None:
            _record_backup(data_dir, interview_id, backup, at)

    content = replace_text(path, text, revision, back_up)
    return _build_script(content)
