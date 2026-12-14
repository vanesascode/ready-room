import type { Piece } from "./script";

export type SearchScope = "titles" | "titles+body";

const PIECE_LINE = /^## ([0-9]+)(?:[ \t]+.*)?$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const LINK = /\[([^\]]*)\]\(#[^)]*\)/g;

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/==/g, "")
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
      bodies[bodies.length - 1] += `${line.replace(LINK, "$1")}\n`;
    }
  }
  return bodies;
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
