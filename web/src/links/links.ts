import { Extension, type Editor } from "@tiptap/core";

import { touchesTitle } from "../editor/formats";
import { listPieces, type PieceSpan } from "../pieces/pieceOps";
import { normalize } from "../search/search";

export type LinkTarget = { id: string; title: string };

export type LinkState = { blocked: string | null; replacing: boolean };

export type LinkMenuInfo = {
  id: string;
  title: string | null;
  top: number;
  left: number;
};

export const LINK_BLOCKED = {
  empty: "Selecciona el texto que quieres enlazar",
  title: "Los títulos no se enlazan",
  crosses: "El texto seleccionado está en dos piezas: enlaza dentro de una",
};

export const NO_LINK: LinkState = {
  blocked: LINK_BLOCKED.empty,
  replacing: false,
};

function pieceAt(pieces: PieceSpan[], position: number): string | null {
  return (
    pieces.find((piece) => piece.from < position && position <= piece.to)?.id ??
    null
  );
}

export function linkState(current: Editor): LinkState {
  const { from, to, empty } = current.state.selection;
  const pieces = listPieces(current.state.doc);
  const blocked = empty
    ? LINK_BLOCKED.empty
    : pieceAt(pieces, from) !== pieceAt(pieces, to)
      ? LINK_BLOCKED.crosses
      : touchesTitle(current)
        ? LINK_BLOCKED.title
        : null;
  return {
    blocked,
    replacing: current.state.doc.rangeHasMark(
      from,
      to,
      current.schema.marks.link,
    ),
  };
}

export function linkTargets(current: Editor): LinkTarget[] {
  const pieces = listPieces(current.state.doc);
  const here = pieceAt(pieces, current.state.selection.from);
  return pieces
    .filter((piece) => piece.id !== here)
    .map(({ id, title }) => ({ id, title }));
}

export function filterTargets(
  targets: LinkTarget[],
  query: string,
): LinkTarget[] {
  const wanted = normalize(query.trim());
  return targets.filter((target) => normalize(target.title).includes(wanted));
}

export function pieceTitle(current: Editor, id: string): string | null {
  return (
    listPieces(current.state.doc).find((piece) => piece.id === id)?.title ??
    null
  );
}

export function selectLink(current: Editor) {
  current
    .chain()
    .focus(null, { scrollIntoView: false })
    .extendMarkRange("link")
    .run();
}

export function removeLink(current: Editor) {
  current
    .chain()
    .focus(null, { scrollIntoView: false })
    .extendMarkRange("link")
    .unsetLink()
    .run();
}

export function linkTo(current: Editor, id: string) {
  current
    .chain()
    .focus(null, { scrollIntoView: false })
    .setLink({ href: `#${id}` })
    .run();
}

export function linkShortcut(onOpen: () => void) {
  return Extension.create({
    name: "linkShortcut",
    addKeyboardShortcuts() {
      return {
        "Mod-k": () => {
          if (this.editor.isEditable) {
            onOpen();
          }
          return true;
        },
      };
    },
  });
}
