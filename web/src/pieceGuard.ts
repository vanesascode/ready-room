import { Extension } from "@tiptap/core";
import type { Node as ProseNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, Selection, TextSelection } from "@tiptap/pm/state";

import { listPieces, PIECE_ACTION } from "./pieceOps";
import { PIECE_HEADING } from "./pieces";

export type Rejection = "create" | "change";

const HISTORY_META = "history$";
const BLUR_META = "pieceBlur";
const emptiedKey = new PluginKey<Set<string>>("pieceEmptied");

type Shape = {
  ids: string;
  pieces: number;
  plain: number;
  lookalikes: number;
  multiline: number;
};

const PIECE_LINE = /(^|\n)##[ \t]+[0-9]+([ \t]|$)/;

function filledTitles(doc: ProseNode): Map<string, boolean> {
  const titles = new Map<string, boolean>();
  doc.forEach((node) => {
    const id = node.attrs.pieceId as string | undefined;
    if (node.type.name === "heading" && id && !titles.has(id)) {
      titles.set(id, node.content.size > 0);
    }
  });
  return titles;
}

function shapeOf(doc: ProseNode): Shape {
  const pieces = listPieces(doc);
  let plain = 0;
  let lookalikes = 0;
  let multiline = 0;
  doc.descendants((node) => {
    if (!node.isTextblock) {
      return true;
    }
    const text = node.textBetween(0, node.content.size, "\n", "\n");
    if (node.attrs.pieceId) {
      multiline += text.includes("\n") ? 1 : 0;
    } else {
      const heading = node.type.name === "heading" && node.attrs.level === 2;
      plain += heading ? 1 : 0;
      lookalikes +=
        PIECE_LINE.test(text) || (heading && PIECE_HEADING.test(text)) ? 1 : 0;
    }
    return false;
  });
  return {
    ids: pieces.map((piece) => piece.id).join(","),
    pieces: pieces.length,
    plain,
    lookalikes,
    multiline,
  };
}

export function pieceGuard(onReject: (kind: Rejection) => void) {
  return Extension.create({
    name: "pieceGuard",
    priority: 1000,
    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: emptiedKey,
          state: {
            init: () => new Set<string>(),
            apply(transaction, pending, oldState, newState) {
              const now = filledTitles(newState.doc);
              const next = new Set(
                [...pending].filter((id) => now.get(id) === false),
              );
              if (
                transaction.docChanged &&
                !transaction.getMeta(PIECE_ACTION) &&
                !transaction.getMeta(HISTORY_META)
              ) {
                const was = filledTitles(oldState.doc);
                for (const [id, filled] of now) {
                  if (!filled && was.get(id) === true) {
                    next.add(id);
                  }
                }
              }
              return next;
            },
          },
          props: {
            handleDOMEvents: {
              blur(view) {
                view.dispatch(view.state.tr.setMeta(BLUR_META, true));
                return false;
              },
            },
          },
          appendTransaction(transactions, _oldState, newState) {
            const pending = emptiedKey.getState(newState);
            if (!pending || pending.size === 0) {
              return null;
            }
            const left = transactions.some((transaction) =>
              transaction.getMeta(BLUR_META),
            );
            const { from, to } = newState.selection;
            const pieceCount = listPieces(newState.doc).length;
            const spans: { from: number; to: number }[] = [];
            newState.doc.forEach((node, start) => {
              const id = node.attrs.pieceId as string | undefined;
              const end = start + node.nodeSize;
              const inside = from >= start && to <= end;
              if (
                id &&
                pieceCount > 1 &&
                pending.has(id) &&
                (left || !inside)
              ) {
                spans.push({ from: start, to: end });
              }
            });
            if (spans.length === 0) {
              return null;
            }
            const transaction = newState.tr;
            for (const span of [...spans].reverse()) {
              transaction.delete(span.from, span.to);
            }
            if (spans.some((span) => from >= span.from && to <= span.to)) {
              transaction.setSelection(
                Selection.near(
                  transaction.doc.resolve(
                    Math.min(spans[0].from, transaction.doc.content.size),
                  ),
                  -1,
                ),
              );
            }
            return transaction.setMeta(PIECE_ACTION, true);
          },
          filterTransaction(transaction, state) {
            if (
              !transaction.docChanged ||
              transaction.getMeta(PIECE_ACTION) ||
              transaction.getMeta(HISTORY_META)
            ) {
              return true;
            }
            const before = shapeOf(state.doc);
            const after = shapeOf(transaction.doc);
            const created =
              after.pieces > before.pieces ||
              after.plain > before.plain ||
              after.lookalikes > before.lookalikes;
            const broken = after.multiline > before.multiline;
            if (before.ids === after.ids && !created && !broken) {
              return true;
            }
            if (after.pieces >= before.pieces) {
              onReject(created ? "create" : "change");
            }
            return false;
          },
        }),
      ];
    },
    addKeyboardShortcuts() {
      return {
        "Shift-Enter": ({ editor }) =>
          Boolean(editor.state.selection.$from.parent.attrs.pieceId),
        Backspace: ({ editor }) => {
          const { selection } = editor.state;
          const { $from, empty } = selection;
          return (
            empty &&
            $from.parentOffset === 0 &&
            $from.parent.content.size > 0 &&
            Boolean(
              $from.index(0) > 0 &&
              $from.doc.child($from.index(0) - 1).attrs.pieceId,
            )
          );
        },
        Delete: ({ editor }) => {
          const { selection, doc } = editor.state;
          const { $from, empty } = selection;
          const next = doc.maybeChild($from.index(0) + 1);
          return (
            empty &&
            Boolean($from.parent.attrs.pieceId) &&
            $from.parentOffset === $from.parent.content.size &&
            Boolean(next?.isTextblock && next.content.size > 0)
          );
        },
        Enter: ({ editor }) => {
          const { state, view } = editor;
          const { $from } = state.selection;
          if (!$from.parent.attrs.pieceId) {
            return false;
          }
          const end = $from.after();
          const transaction = state.tr;
          const next = state.doc.nodeAt(end);
          if (!next || next.type.name === "heading") {
            transaction.insert(end, state.schema.nodes.paragraph.create());
          }
          transaction.setSelection(
            TextSelection.near(transaction.doc.resolve(end + 1)),
          );
          view.dispatch(transaction.scrollIntoView());
          return true;
        },
      };
    },
  });
}
