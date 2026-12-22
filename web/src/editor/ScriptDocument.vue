<script setup lang="ts">
import { Editor } from "@tiptap/core";
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

import { editorExtensions } from "./editorExtensions";
import type { HighlightColor } from "./highlightColors";
import {
  applyFormat,
  formatsOf,
  type FormatName,
  type Formats,
} from "./formats";
import { MERGE_META, pieceGuard, type Rejection } from "./pieceGuard";
import {
  linkShortcut,
  linkState,
  linkTargets,
  linkTo,
  pieceTitle,
  removeLink,
  selectLink,
  type LinkMenuInfo,
  type LinkState,
} from "../links/links";
import {
  addPiece,
  deletePiece,
  listPieces,
  movePiece,
  movePieceBy,
  piecesLinkingTo,
} from "../pieces/pieceOps";
import { pieceIdFromHref } from "../pieces/pieces";
import { speechItems } from "../read-aloud/readAloud";

const props = defineProps<{ markdown: string; editable: boolean }>();
const emit = defineEmits<{
  followLink: [id: string];
  edited: [];
  rejected: [kind: Rejection];
  mergeAsk: [id: string, title: string, links: number];
  formats: [state: Formats];
  link: [state: LinkState];
  linkShortcut: [];
  linkMenu: [info: LinkMenuInfo];
}>();

const element = ref<HTMLElement | null>(null);
let editor: Editor | null = null;
let cursorPlaced = false;

onMounted(() => {
  editor = new Editor({
    element: element.value,
    extensions: [
      ...editorExtensions(),
      pieceGuard(
        (kind) => emit("rejected", kind),
        (id, title, links) => emit("mergeAsk", id, title, links),
      ),
      linkShortcut(() => emit("linkShortcut")),
    ],
    content: props.markdown,
    contentType: "markdown",
    editable: props.editable,
    onUpdate: () => emit("edited"),
    onSelectionUpdate: () => {
      cursorPlaced = true;
    },
    onCreate: ({ editor: current }) => reportFormats(current),
    onTransaction: ({ editor: current }) => reportFormats(current),
  });
});

function reportFormats(current: Editor) {
  emit("formats", formatsOf(current));
  emit("link", linkState(current));
}

defineExpose({
  getMarkdown: () => editor?.getMarkdown() ?? null,
  speechItems: (fromPieceId: string | null) =>
    editor ? speechItems(editor.state.doc, fromPieceId) : [],
  toggleFormat(name: FormatName) {
    if (editor) {
      applyFormat(editor, name);
    }
  },
  setHighlightColor(color: HighlightColor) {
    editor?.chain().focus().setHighlight({ color }).run();
  },
  linkTargets: () => (editor ? linkTargets(editor) : []),
  linkTo(id: string) {
    if (editor) {
      linkTo(editor, id);
    }
  },
  selectLink() {
    if (editor) {
      selectLink(editor);
    }
  },
  removeLink() {
    if (editor) {
      removeLink(editor);
    }
  },
  focusText() {
    editor?.commands.focus(null, { scrollIntoView: false });
  },
  forgetCursor() {
    cursorPlaced = false;
  },
  addPiece(afterId: string | null, title: string): string | null {
    if (!editor) {
      return null;
    }
    const added = addPiece(
      editor.state,
      afterId,
      title,
      cursorPlaced
        ? editor.state.selection.empty
          ? editor.state.selection.from
          : editor.state.selection.to
        : undefined,
    );
    editor.view.dispatch(added.transaction);
    editor.view.focus();
    return added.id;
  },
  pieceInfo(id: string) {
    if (!editor) {
      return null;
    }
    const pieces = listPieces(editor.state.doc);
    const piece = pieces.find((candidate) => candidate.id === id);
    return piece
      ? {
          title: piece.title,
          links: piecesLinkingTo(editor.state.doc, id),
          pieces: pieces.length,
        }
      : null;
  },
  movePiece(id: string, beforeId: string | null): boolean {
    const transaction = editor ? movePiece(editor.state, id, beforeId) : null;
    if (!editor || !transaction) {
      return false;
    }
    editor.view.dispatch(transaction);
    return true;
  },
  movePieceBy(id: string, step: -1 | 1): boolean {
    const transaction = editor ? movePieceBy(editor.state, id, step) : null;
    if (!editor || !transaction) {
      return false;
    }
    editor.view.dispatch(transaction);
    return true;
  },
  confirmMerge(id: string) {
    editor?.view.dispatch(editor.state.tr.setMeta(MERGE_META, id));
  },
  restoreTitle(id: string, title: string) {
    if (!editor) {
      return;
    }
    let at = -1;
    editor.state.doc.forEach((node, start) => {
      if (at === -1 && node.attrs.pieceId === id) {
        at = start;
      }
    });
    if (at === -1) {
      return;
    }
    editor.view.dispatch(editor.state.tr.insertText(title, at + 1));
    editor.view.focus();
  },
  removePiece(id: string): string | null {
    if (!editor) {
      return null;
    }
    const removed = deletePiece(editor.state, id);
    if (!removed) {
      return null;
    }
    editor.view.dispatch(removed.transaction);
    return removed.openId;
  },
});

watch(
  () => props.editable,
  (editable) => editor?.setEditable(editable, false),
);

onBeforeUnmount(() => editor?.destroy());

function clickLink(event: MouseEvent) {
  const link = (event.target as HTMLElement).closest("a");
  const id = pieceIdFromHref(link?.getAttribute("href") ?? null);
  if (!link || id === null) {
    return;
  }
  event.preventDefault();
  if (!props.editable) {
    emit("followLink", id);
  } else if (editor?.state.selection.empty) {
    const box = link.getBoundingClientRect();
    emit("linkMenu", {
      id,
      title: pieceTitle(editor, id),
      top: box.bottom,
      left: box.left,
    });
  }
}
</script>

<template>
  <div
    ref="element"
    class="script-document"
    data-testid="script-document"
    @click="clickLink"
  />
</template>
