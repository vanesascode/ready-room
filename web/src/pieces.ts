import type { Piece } from "./script";

const PALETTE = [
  "var(--salmon)",
  "var(--amber)",
  "var(--lilac)",
  "var(--blue)",
  "var(--pink)",
];

export const PIECE_HEADING = /^([A-Z][0-9]+)(?:[ \t]+|$)/;

export function pieceColor(index: number): string {
  return PALETTE[index % PALETTE.length];
}

export function pieceDomId(id: string): string {
  return `piece-${id}`;
}

export function pieceColors(pieces: Piece[]): Map<string, string> {
  const colors = new Map<string, string>();
  pieces.forEach((piece, index) => {
    if (!colors.has(piece.id)) {
      colors.set(piece.id, pieceColor(index));
    }
  });
  return colors;
}

export function repeatedIds(pieces: Piece[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const piece of pieces) {
    (seen.has(piece.id) ? repeated : seen).add(piece.id);
  }
  return [...repeated];
}
