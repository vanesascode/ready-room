import { closeHistory } from "@tiptap/pm/history";
import type { Node as ProseNode } from "@tiptap/pm/model";
import {
  TextSelection,
  type EditorState,
  type Transaction,
} from "@tiptap/pm/state";

import { pieceIdFromHref, PREAMBLE_ID } from "./pieces";

export const PIECE_ACTION = "pieceAction";

export type PieceSpan = { id: string; title: string; from: number; to: number };

export function listPieces(doc: ProseNode): PieceSpan[] {
  const heads: Omit<PieceSpan, "to">[] = [];
  doc.forEach((node, from) => {
    const id = node.attrs.pieceId as string | undefined;
    if (node.type.name === "heading" && node.attrs.level === 2 && id) {
      heads.push({ id, title: node.textContent.trim(), from });
    }
  });
  return heads.map((head, index) => ({
    ...head,
    to: heads[index + 1]?.from ?? doc.content.size,
  }));
}

export function nextFreeId(ids: string[]): string {
  return String(Math.max(0, ...ids.map(Number)) + 1);
}

export function piecesLinkingTo(doc: ProseNode, id: string): number {
  return listPieces(doc).filter((piece) => {
    if (piece.id === id) {
      return false;
    }
    let linked = false;
    doc.nodesBetween(piece.from, piece.to, (node) => {
      if (
        node.marks.some(
          (mark) =>
            mark.type.name === "link" &&
            pieceIdFromHref(mark.attrs.href as string | null) === id,
        )
      ) {
        linked = true;
      }
      return !linked;
    });
    return linked;
  }).length;
}

function insertionPoint(
  doc: ProseNode,
  piece: PieceSpan,
  cursor: number | undefined,
): number {
  if (cursor === undefined) {
    return piece.to;
  }
  if (cursor === piece.from + 1) {
    return piece.from;
  }
  const $cursor = doc.resolve(cursor);
  if ($cursor.depth === 0) {
    return cursor;
  }
  return $cursor.node(1).attrs.pieceId ? piece.to : $cursor.after(1);
}

export function addPiece(
  state: EditorState,
  afterId: string | null,
  title: string,
  cursor?: number,
): { transaction: Transaction; id: string } {
  const pieces = listPieces(state.doc);
  const inPreamble =
    cursor !== undefined && pieces.length > 0 && cursor < pieces[0].from;
  const under =
    cursor === undefined
      ? undefined
      : pieces.find((piece) => cursor >= piece.from && cursor < piece.to);
  const after =
    under ?? pieces.find((piece) => piece.id === afterId) ?? pieces.at(-1);
  const id = nextFreeId(pieces.map((piece) => piece.id));
  const heading = state.schema.nodes.heading.create(
    { level: 2, pieceId: id },
    title === "" ? null : state.schema.text(title),
  );
  const transaction = closeHistory(state.tr);
  const emptyDoc =
    state.doc.childCount === 1 &&
    state.doc.firstChild?.type.name === "paragraph" &&
    state.doc.firstChild.content.size === 0;
  const atPreamble = inPreamble
    ? state.doc.resolve(cursor).depth === 0
      ? cursor
      : state.doc.resolve(cursor).after(1)
    : afterId === PREAMBLE_ID && !under && pieces.length > 0
      ? pieces[0].from
      : null;
  const at = emptyDoc
    ? 0
    : atPreamble !== null
      ? atPreamble
      : after
        ? insertionPoint(state.doc, after, under ? cursor : undefined)
        : state.doc.content.size;
  if (emptyDoc) {
    transaction.replaceWith(0, state.doc.content.size, heading);
  } else {
    transaction.insert(at, heading);
  }
  transaction.setSelection(
    TextSelection.create(transaction.doc, at + 1, at + 1 + title.length),
  );
  transaction.setMeta(PIECE_ACTION, true).scrollIntoView();
  return { transaction, id };
}

export function deletePiece(
  state: EditorState,
  id: string,
): { transaction: Transaction; openId: string } | null {
  const pieces = listPieces(state.doc);
  const index = pieces.findIndex((piece) => piece.id === id);
  if (index === -1 || pieces.length === 1) {
    return null;
  }
  const neighbour = pieces[index + 1] ?? pieces[index - 1];
  const transaction = closeHistory(state.tr)
    .delete(pieces[index].from, pieces[index].to)
    .setMeta(PIECE_ACTION, true);
  return { transaction, openId: neighbour.id };
}

export function movePiece(
  state: EditorState,
  id: string,
  beforeId: string | null,
): Transaction | null {
  const pieces = listPieces(state.doc);
  const moving = pieces.find((piece) => piece.id === id);
  const target =
    beforeId === null
      ? { from: state.doc.content.size }
      : pieces.find((piece) => piece.id === beforeId);
  if (!moving || !target || beforeId === id) {
    return null;
  }
  const at = target.from;
  if (at === moving.from || at === moving.to) {
    return null;
  }
  const content = state.doc.slice(moving.from, moving.to).content;
  const transaction = closeHistory(state.tr);
  if (at > moving.to) {
    transaction.insert(at, content).delete(moving.from, moving.to);
  } else {
    transaction.delete(moving.from, moving.to).insert(at, content);
  }
  return transaction.setMeta(PIECE_ACTION, true).scrollIntoView();
}

export function movePieceBy(
  state: EditorState,
  id: string,
  step: -1 | 1,
): Transaction | null {
  const pieces = listPieces(state.doc);
  const index = pieces.findIndex((piece) => piece.id === id);
  if (index === -1) {
    return null;
  }
  if (step === -1) {
    return index === 0 ? null : movePiece(state, id, pieces[index - 1].id);
  }
  return index === pieces.length - 1
    ? null
    : movePiece(state, id, pieces[index + 2]?.id ?? null);
}
