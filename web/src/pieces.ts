import type { Piece } from "./script";

export const PIECE_HEADING = /^([0-9]+)(?:[ \t]+|$)/;

export function pieceDomId(id: string): string {
  return `piece-${id}`;
}

export function repeatedIds(pieces: Piece[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const piece of pieces) {
    (seen.has(piece.id) ? repeated : seen).add(piece.id);
  }
  return [...repeated];
}
