<script setup lang="ts">
import { Editor } from "@tiptap/core";
import Highlight from "@tiptap/extension-highlight";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

import { pieceMarks } from "./pieceMarks";
import { pieceIdFromHref } from "./pieces";

const props = defineProps<{ markdown: string; editable: boolean }>();
const emit = defineEmits<{ followLink: [id: string]; edited: [] }>();

const element = ref<HTMLElement | null>(null);
let editor: Editor | null = null;

onMounted(() => {
  editor = new Editor({
    element: element.value,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false },
        trailingNode: false,
      }),
      Highlight,
      Markdown,
      pieceMarks(),
    ],
    content: props.markdown,
    contentType: "markdown",
    editable: props.editable,
    onUpdate: () => emit("edited"),
  });
});

defineExpose({ getMarkdown: () => editor?.getMarkdown() ?? null });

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
