<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";

import { pieceColors, pieceDomId } from "./pieces";
import type { Piece } from "./script";

const props = defineProps<{ pieces: Piece[]; activeId: string | null }>();
const colors = computed(() => pieceColors(props.pieces));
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
  if (link.offsetTop < container.scrollTop) {
    container.scrollTop = link.offsetTop;
  } else if (
    link.offsetTop + link.offsetHeight >
    container.scrollTop + container.clientHeight
  ) {
    container.scrollTop =
      link.offsetTop + link.offsetHeight - container.clientHeight;
  }
});
const emit = defineEmits<{ select: [id: string] }>();
</script>

<template>
  <nav ref="nav" class="outline" aria-label="Esquema">
    <a
      v-for="(piece, index) in pieces"
      :key="index"
      :href="`#${pieceDomId(piece.id)}`"
      :class="{ active: index === activeIndex }"
      :aria-current="index === activeIndex ? 'true' : undefined"
      :style="{ '--c': colors.get(piece.id) }"
      @click.prevent="emit('select', piece.id)"
    >
      {{ piece.title }}
    </a>
  </nav>
</template>
