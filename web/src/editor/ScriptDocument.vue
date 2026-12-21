<script setup lang="ts">
import { Editor } from "@tiptap/core";
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

import { editorExtensions } from "./editorExtensions";
import { MERGE_META, pieceGuard, type Rejection } from "./pieceGuard";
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

export type Formats = Record<
  "underline" | "highlight",
  { active: boolean; allowed: boolean }
>;

const props = defineProps<{ markdown: string; editable: boolean }>();
const emit = defineEmits<{
  followLink: [id: string];
  edited: [];
  rejected: [kind: Rejection];
  mergeAsk: [id: string, title: string, links: number];
  formats: [state: Formats];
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
  emit("formats", {
    underline: {
      active: current.isActive("underline"),
      allowed: current.can().toggleUnderline(),
    },
    highlight: {
      active: current.isActive("highlight"),
      allowed: current.can().toggleHighlight(),
    },
  });
}

defineExpose({
  getMarkdown: () => editor?.getMarkdown() ?? null,
  speechItems: (fromPieceId: string | null) =>
    editor ? speechItems(editor.state.doc, fromPieceId) : [],
  toggleUnderline() {
    editor?.chain().focus().toggleUnderline().run();
  },
  toggleHighlight() {
    editor?.chain().focus().toggleHighlight().run();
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

function followLink(event: MouseEvent) {
  if (props.editable) {
    return;
  }
  const link = (event.target as HTMLElement).closest("a");
  const id = pieceIdFromHref(link?.getAttribute("href") ?? null);
  if (id !== null) {
    event.preventDefault();
    emit("followLink", id);
  }
}
</script>

<template>
  <div
    ref="element"
    class="script-document"
    data-testid="script-document"
    @click="followLink"
  />
</template>
