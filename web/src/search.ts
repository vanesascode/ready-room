import type { Piece } from "./script";

export type SearchScope = "titles" | "titles+body";

const PIECE_LINE = /^## ([0-9]+)(?:[ \t]+[^\n]*)?$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})([^\n]*)$/;
const LINK = /!?\[([^\]]*)\]\([^)]*\)/g;
const LINE_PREFIX =
  /^ {0,3}(?:(?:>[ \t]?)+|#{1,6}[ \t]+|[-*+][ \t]+|\d+[.)][ \t]+)+/;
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
    .map((line) => line.replace(LINE_PREFIX, ""))
    .join(" ")
    .replace(LINK, "$1")
    .replace(INLINE_MARKS, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function pieceBodies(markdown: string): string[] {
  const bodies: string[] = [];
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
    }
  }
  return bodies.map(visibleText);
}

export function searchPieces(
  markdown: string,
  pieces: Piece[],
  query: string,
  scope: SearchScope,
): Piece[] {
  const needle = normalize(query.trim());
  if (needle === "") {
    return pieces;
  }
  const bodies = scope === "titles+body" ? pieceBodies(markdown) : [];
  return pieces.filter(
    (piece, index) =>
      normalize(piece.title).includes(needle) ||
      normalize(bodies[index] ?? "").includes(needle),
  );
}
