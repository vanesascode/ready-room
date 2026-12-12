<script setup lang="ts">
import { computed } from "vue";

import { pieceColors, pieceDomId } from "./pieces";
import type { Piece } from "./script";

const props = defineProps<{ pieces: Piece[] }>();
const colors = computed(() => pieceColors(props.pieces));
const emit = defineEmits<{ select: [id: string] }>();
</script>

<template>
  <nav class="outline" aria-label="Esquema">
    <a
      v-for="(piece, index) in pieces"
      :key="index"
      :href="`#${pieceDomId(piece.id)}`"
      :style="{ '--c': colors.get(piece.id) }"
      @click.prevent="emit('select', piece.id)"
    >
      {{ piece.title }}
    </a>
  </nav>
</template>
