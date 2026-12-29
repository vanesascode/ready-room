import html
import re
import unicodedata
from collections.abc import Collection, Sequence
from dataclasses import dataclass
from typing import Literal
from urllib.parse import unquote

from server.interviews.context_store import ContextName
from server.interviews.script_store import Piece, split_pieces

SourceName = Literal["guion", "instrucciones"] | ContextName

_URL_CHAR = r"[^()\\\s]|\\."
_MAX_NESTED_PARENTHESES = 32


def _in_parentheses(depth: int) -> str:
    inside = _URL_CHAR if depth == 1 else rf"{_URL_CHAR}|{_in_parentheses(depth - 1)}"
    return rf"\((?:{inside})*+\)"


_IN_PARENTHESES = _in_parentheses(_MAX_NESTED_PARENTHESES)
_LINK_URL = rf"(?:<[^<>\n]*>|(?:{_URL_CHAR}|{_IN_PARENTHESES})*+)"
_LINK_TITLE = r"""(?:"(?:[^"\\]|\\.)*+"|'(?:[^'\\]|\\.)*+')"""
_LINK = re.compile(
    rf"\[([^\]]*)\]\((?:\s*+{_LINK_URL}(?:\s++{_LINK_TITLE})?\s*+|[^)]*)\)"
)
_QUOTE_MARKS = re.compile(r"^[ \t]*(?:>[ \t]?)+", re.MULTILINE)
_BLOCK_TAG = re.compile(r"</?(?:br|p|div|li|td|th|tr|hr)\b[^<>]*>", re.IGNORECASE)
_TAG = re.compile(r"</?[A-Za-z][^<>]*>")
_ESCAPE = re.compile(r"\\([!-/:-@\[-`{-~])?")
_ESCAPE_OR_MARK = re.compile(r"\\([!-/:-@\[-`{-~])?|[*~=`]")
_ESCAPE_OR_MARK_OR_UNDERSCORE = re.compile(r"\\([!-/:-@\[-`{-~])?|[*~=`_]")
_SPACES = re.compile(r"\s+")
_WORD_SEPARATOR = r"[-\s_./+\u2010-\u2015]+"
_JOINED_WORDS = re.compile(rf"(?<=[^\W_]){_WORD_SEPARATOR}(?=[^\W_])")
_WORD_EDGE = r"(?:(?<![^\W_])|(?![^\W_]))"


@dataclass(frozen=True)
class Source:
    name: SourceName
    text: str


@dataclass(frozen=True)
class Place:
    source: SourceName
    piece: Piece | None


@dataclass(frozen=True)
class Finding:
    term: str
    places: list[Place]


class NoSensitiveTerms(Exception):
    pass


class SensitiveTermsFound(Exception):
    def __init__(self, findings: list[Finding]) -> None:
        super().__init__("Sensitive terms found")
        self.findings = findings


def _is_raised_sign(char: str) -> bool:
    return unicodedata.category(char) in ("No", "So") and unicodedata.decomposition(
        char
    ).startswith(("<super>", "<sub>"))


def _fold(text: str) -> str:
    spaced = "".join(f" {char} " if _is_raised_sign(char) else char for char in text)
    lowered = unicodedata.normalize("NFKD", spaced).casefold()
    visible = "".join(
        char
        for char in unicodedata.normalize("NFKD", lowered)
        if unicodedata.category(char) not in ("Mn", "Cf")
    )
    return _SPACES.sub(" ", visible).strip()


def _without_format(without_links: str) -> list[str]:
    plain = _QUOTE_MARKS.sub("", without_links)
    plain = _TAG.sub("", _BLOCK_TAG.sub(" ", plain))
    return [
        html.unescape(marks.sub(lambda match: match.group(1) or "", plain))
        for marks in (_ESCAPE, _ESCAPE_OR_MARK, _ESCAPE_OR_MARK_OR_UNDERSCORE)
    ]


def _readings(text: str) -> list[str]:
    decoded = unquote(text)
    without_links = {unquote(_LINK.sub(r"\1", text)), _LINK.sub(r"\1", decoded)}
    readings = [text, decoded]
    for reading in without_links:
        readings += _without_format(reading)
    return [_fold(reading) for reading in readings]


def _term_pattern(term: str) -> re.Pattern[str]:
    words = _WORD_SEPARATOR.join(map(re.escape, _JOINED_WORDS.split(_fold(term))))
    return re.compile(_WORD_EDGE + words + _WORD_EDGE)


def _sections(sources: Sequence[Source]) -> list[tuple[Place, str]]:
    sections: list[tuple[Place, str]] = []
    for source in sources:
        if source.name == "guion":
            sections += [
                (Place(source.name, piece), text)
                for piece, text in split_pieces(source.text)
            ]
        else:
            sections.append((Place(source.name, None), source.text))
    return sections


def find_sensitive_terms(
    terms: Sequence[str], sources: Sequence[Source]
) -> list[Finding]:
    sections = [(place, _readings(text)) for place, text in _sections(sources)]
    findings: list[Finding] = []
    for term in dict.fromkeys(terms):
        pattern = _term_pattern(term)
        places = [
            place for place, readings in sections if any(map(pattern.search, readings))
        ]
        if places:
            findings.append(Finding(term, places))
    return findings


def ensure_nothing_sensitive(
    terms: Sequence[str], sources: Sequence[Source], confirmed: Collection[str]
) -> None:
    if not terms:
        raise NoSensitiveTerms("The list of sensitive terms is empty")
    findings = find_sensitive_terms(terms, sources)
    if any(finding.term not in confirmed for finding in findings):
        raise SensitiveTermsFound(findings)
