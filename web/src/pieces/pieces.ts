import type { Piece } from "../api/script";

export const PREAMBLE_ID = "inicio";
export const PREAMBLE_TITLE = "Introducción";

export const PIECE_HEADING = /^([0-9]+)(?:[ \t]+|$)/;

export function pieceIdFromHref(href: string | null): string | null {
  const id = href?.startsWith("#") ? href.slice(1) : "";
  return id === "" ? null : id;
}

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

export const PIECE_DRAG_TYPE = "application/x-piece-id";
