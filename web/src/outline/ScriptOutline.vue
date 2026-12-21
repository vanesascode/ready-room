<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";

import { dropBeforeId, dropPosition, type DropPosition } from "./outlineDrag";
import { scrollTopToReveal } from "./outlineScroll";
import { PIECE_DRAG_TYPE, pieceDomId, PREAMBLE_ID } from "../pieces/pieces";
import type { Piece } from "../api/script";

const props = defineProps<{
  pieces: Piece[];
  activeId: string | null;
  reorderable?: boolean;
}>();
const activeIndex = computed(() =>
  props.pieces.findIndex((piece) => piece.id === props.activeId),
);
const nav = ref<HTMLElement | null>(null);

watch(activeIndex, async () => {
  await nextTick();
  const container = nav.value;
  const link = container?.querySelector<HTMLElement>("[aria-current=true]");
  if (!container || !link) {
    return;
  }
  const itemTop =
    link.getBoundingClientRect().top -
    container.getBoundingClientRect().top +
    container.scrollTop;
  container.scrollTop = scrollTopToReveal(
    itemTop,
    link.offsetHeight,
    container.scrollTop,
    container.clientHeight,
  );
});
const emit = defineEmits<{
  select: [id: string];
  move: [id: string, beforeId: string | null];
  moveBy: [id: string, step: -1 | 1];
}>();

const draggingId = ref<string | null>(null);
const dropAt = ref<{ index: number; position: DropPosition } | null>(null);
let refocusId: string | null = null;

watch(
  () => props.pieces,
  async () => {
    if (refocusId === null) {
      return;
    }
    const id = refocusId;
    refocusId = null;
    await nextTick();
    const active = document.activeElement;
    if (active && active !== document.body && !nav.value?.contains(active)) {
      return;
    }
    nav.value?.querySelector<HTMLElement>(`[data-piece-id="${id}"]`)?.focus();
  },
);

function canMove(id: string) {
  return props.reorderable === true && id !== PREAMBLE_ID;
}

function onDragStart(event: DragEvent, id: string) {
  if (!canMove(id)) {
    event.preventDefault();
    return;
  }
  draggingId.value = id;
  event.dataTransfer?.clearData();
  event.dataTransfer?.setData(PIECE_DRAG_TYPE, id);
}

function onDragOver(event: DragEvent, index: number) {
  if (draggingId.value === null) {
    return;
  }
  event.preventDefault();
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  dropAt.value = {
    index,
    position: dropPosition(event.clientY, rect.top, rect.height),
  };
}

function onDrop(event: DragEvent) {
  event.preventDefault();
  const id = draggingId.value;
  const target = dropAt.value;
  onDragEnd();
  if (id === null || target === null) {
    return;
  }
  const beforeId = dropBeforeId(
    props.pieces.map((piece) => piece.id),
    props.pieces[target.index].id,
    target.position,
  );
  if (beforeId !== undefined) {
    emit("move", id, beforeId);
  }
}

function onDragEnd() {
  draggingId.value = null;
  dropAt.value = null;
}

function onKeydown(event: KeyboardEvent, id: string) {
  if (!event.altKey || !canMove(id)) {
    return;
  }
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    refocusId = id;
    emit("moveBy", id, event.key === "ArrowUp" ? -1 : 1);
  }
}
</script>

<template>
  <nav ref="nav" class="outline" aria-label="Esquema">
    <a
      v-for="(piece, index) in pieces"
      :key="index"
      :href="`#${pieceDomId(piece.id)}`"
      data-testid="outline-item"
      :aria-current="index === activeIndex ? 'true' : undefined"
      :draggable="canMove(piece.id)"
      :data-piece-id="piece.id"
      :data-dragging="draggingId === piece.id ? 'true' : undefined"
      :data-drop="dropAt?.index === index ? dropAt.position : undefined"
      @click.prevent="emit('select', piece.id)"
      @dragstart="onDragStart($event, piece.id)"
      @dragover="onDragOver($event, index)"
      @drop="onDrop"
      @dragend="onDragEnd"
      @keydown="onKeydown($event, piece.id)"
    >
      {{ piece.title }}
    </a>
  </nav>
</template>
