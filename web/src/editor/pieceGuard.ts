import { Extension } from "@tiptap/core";
import type { Node as ProseNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, Selection, TextSelection } from "@tiptap/pm/state";

import { listPieces, PIECE_ACTION, piecesLinkingTo } from "../pieces/pieceOps";
import { PIECE_DRAG_TYPE, PIECE_HEADING } from "../pieces/pieces";

export type Rejection = "create" | "change";

const HISTORY_META = "history$";
const BLUR_META = "pieceBlur";
export const MERGE_META = "pieceMerge";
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

export function pieceGuard(
  onReject: (kind: Rejection) => void,
  onMergeAsk: (id: string, title: string, links: number) => void = () => {},
) {
  const asked = new Set<string>();
  const titles = new Map<string, string>();
  return Extension.create({
    name: "pieceGuard",
    priority: 1000,
    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: emptiedKey,
          state: {
            init: (_config, state) => {
              state.doc.forEach((node) => {
                const id = node.attrs.pieceId as string | undefined;
                if (id && node.content.size > 0) {
                  titles.set(id, node.textContent);
                }
              });
              return new Set<string>();
            },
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
            handleDrop(_view, event) {
              return (
                event.dataTransfer?.types.includes(PIECE_DRAG_TYPE) ?? false
              );
            },
            handleDOMEvents: {
              blur(view) {
                view.dispatch(view.state.tr.setMeta(BLUR_META, true));
                return false;
              },
            },
          },
          appendTransaction(transactions, _oldState, newState) {
            const pending = emptiedKey.getState(newState);
            const caret = newState.selection;
            newState.doc.forEach((node, start) => {
              const id = node.attrs.pieceId as string | undefined;
              const inside =
                caret.from >= start && caret.to <= start + node.nodeSize;
              if (id && node.content.size > 0 && (!inside || !titles.has(id))) {
                titles.set(id, node.textContent);
              }
            });
            for (const id of asked) {
              if (!pending?.has(id)) {
                asked.delete(id);
              }
            }
            if (!pending || pending.size === 0) {
              return null;
            }
            const approved = new Set(
              transactions
                .map((transaction) => transaction.getMeta(MERGE_META))
                .filter((id): id is string => typeof id === "string"),
            );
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
                !id ||
                pieceCount <= 1 ||
                !pending.has(id) ||
                !(approved.has(id) || left || !inside)
              ) {
                return;
              }
              const links = piecesLinkingTo(newState.doc, id);
              if (links === 0 || approved.has(id)) {
                spans.push({ from: start, to: end });
              } else if (!asked.has(id)) {
                asked.add(id);
                const title = titles.get(id) ?? "";
                queueMicrotask(() => onMergeAsk(id, title, links));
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
            !$from.parent.attrs.indent &&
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
