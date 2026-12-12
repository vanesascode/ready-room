import re
from dataclasses import dataclass
from pathlib import Path

SCRIPT_FILE = "guion.md"
UNTITLED = "Sin título"

_PIECE_HEADING = re.compile(r"## ([A-Z][0-9]+)(?:[ \t]+(.*?))?[ \t]*")
_CLOSING_HASHES = re.compile(r"(?:^|[ \t]+)#+[ \t]*$")
_FENCE = re.compile(r" {0,3}(`{3,}|~{3,})(.*)")
_INTERVIEW_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]*")


class InterviewNotFound(Exception):
    pass


class ScriptUnreadable(Exception):
    pass


@dataclass(frozen=True)
class Piece:
    id: str
    title: str


@dataclass(frozen=True)
class Script:
    markdown: str
    pieces: list[Piece]


def _opens_code_block(fence: re.Match[str]) -> bool:
    marker, info = fence.groups()
    return not (marker[0] == "`" and "`" in info)


def _closes_code_block(fence: re.Match[str], opening: str) -> bool:
    marker, info = fence.groups()
    return marker[0] == opening[0] and len(marker) >= len(opening) and not info.strip()


def derive_pieces(markdown: str) -> list[Piece]:
    pieces: list[Piece] = []
    opening: str | None = None
    for line in markdown.splitlines():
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
                pieces.append(Piece(heading.group(1), title or UNTITLED))
    return pieces


def read_script(data_dir: Path, interview_id: str) -> Script:
    if not _INTERVIEW_ID.fullmatch(interview_id):
        raise InterviewNotFound(interview_id)
    root = data_dir.resolve()
    folder = (data_dir / interview_id).resolve()
    if not folder.is_dir() or not folder.is_relative_to(root):
        raise InterviewNotFound(interview_id)
    path = (folder / SCRIPT_FILE).resolve()
    if not path.is_relative_to(root):
        raise InterviewNotFound(interview_id)
    if not path.exists():
        return Script("", [])
    if not path.is_file():
        raise ScriptUnreadable("Script path is not a file")
    try:
        markdown = path.read_text(encoding="utf-8-sig")
    except UnicodeDecodeError:
        raise ScriptUnreadable("Script file is not valid UTF-8") from None
    return Script(markdown, derive_pieces(markdown))
