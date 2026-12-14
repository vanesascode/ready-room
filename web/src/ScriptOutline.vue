<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";

import { scrollTopToReveal } from "./outlineScroll";
import { pieceDomId } from "./pieces";
import type { Piece } from "./script";

const props = defineProps<{ pieces: Piece[]; activeId: string | null }>();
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
const emit = defineEmits<{ select: [id: string] }>();
</script>

<template>
  <nav ref="nav" class="outline" aria-label="Esquema">
    <a
      v-for="(piece, index) in pieces"
      :key="index"
      :href="`#${pieceDomId(piece.id)}`"
      data-testid="outline-item"
      :aria-current="index === activeIndex ? 'true' : undefined"
      @click.prevent="emit('select', piece.id)"
    >
      {{ piece.title }}
    </a>
  </nav>
</template>
