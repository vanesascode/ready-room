<script setup lang="ts">
import { Editor } from "@tiptap/core";
import Highlight from "@tiptap/extension-highlight";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { onBeforeUnmount, onMounted, ref } from "vue";

import { pieceMarks } from "./pieceMarks";

const props = defineProps<{ markdown: string }>();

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
    editable: false,
  });
});

onBeforeUnmount(() => editor?.destroy());
</script>

<template>
  <div ref="element" class="script-document" data-testid="script-document" />
</template>
