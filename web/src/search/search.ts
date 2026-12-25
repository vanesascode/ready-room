import { PREAMBLE_ID, PREAMBLE_TITLE } from "../pieces/pieces";
import type { Piece } from "../api/script";

export type SearchScope = "titles" | "titles+body";

const PIECE_LINE = /^## ([0-9]+)(?:[ \t]+[^\n]*)?$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})([^\n]*)$/;
const LINK = /!?\[([^\]]*)\]\([^)]*\)/g;
const LINE_PREFIX =
  /^ {0,3}(?:(?:>[ \t]?)+|#{1,6}[ \t]+|[-*+][ \t]+|\d+[.)][ \t]+)+/;
const INDENT_MARK = /^<!-- sangria: \d+ -->[ \t]*$/;
const HTML_TAG = /<\/?[a-z][^>]*>/gi;
const MARKDOWN_ESCAPE = /\\([\\`*_{}[\]()#+\-.!|>~=])/g;
const INLINE_MARKS = /\*+|~~|`+|__+|(?<![\p{L}\p{N}])_+|_+(?![\p{L}\p{N}])/gu;

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/==/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function closesFence(line: string, opening: string): boolean {
  const fence = FENCE.exec(line);
  return (
    fence !== null &&
    fence[1][0] === opening[0] &&
    fence[1].length >= opening.length &&
    fence[2].trim() === ""
  );
}

function visibleText(markdown: string): string {
  return markdown
    .split("\n")
    .map((line) => line.replace(INDENT_MARK, "").replace(LINE_PREFIX, ""))
    .join(" ")
    .replace(LINK, "$1")
    .replace(MARKDOWN_ESCAPE, "$1")
    .replace(HTML_TAG, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(INLINE_MARKS, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitText(markdown: string): { preamble: string; bodies: string[] } {
  const bodies: string[] = [];
  let preamble = "";
  let opening: string | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const fence = FENCE.exec(line);
    if (opening !== null) {
      if (closesFence(line, opening)) {
        opening = null;
      }
    } else if (fence && !(fence[1][0] === "`" && fence[2].includes("`"))) {
      opening = fence[1];
    } else if (PIECE_LINE.test(line)) {
      bodies.push("");
      continue;
    }
    if (bodies.length > 0) {
      bodies[bodies.length - 1] += `${line}\n`;
    } else {
      preamble += `${line}\n`;
    }
  }
  return { preamble: visibleText(preamble), bodies: bodies.map(visibleText) };
}

export function pieceBodies(markdown: string): string[] {
  return splitText(markdown).bodies;
}

export function hasPreamble(markdown: string): boolean {
  return splitText(markdown).preamble !== "";
}

export function searchPieces(
  markdown: string,
  pieces: Piece[],
  query: string,
  scope: SearchScope,
): Piece[] {
  const needle = normalize(query.trim());
  const text = splitText(markdown);
  const withPreamble = text.preamble !== "";
  const all = withPreamble
    ? [{ id: PREAMBLE_ID, title: PREAMBLE_TITLE }, ...pieces]
    : pieces;
  if (needle === "") {
    return all;
  }
  const bodies =
    scope === "titles+body"
      ? withPreamble
        ? [text.preamble, ...text.bodies]
        : text.bodies
      : [];
  return all.filter(
    (piece, index) =>
      normalize(piece.title).includes(needle) ||
      normalize(bodies[index] ?? "").includes(needle),
  );
}
