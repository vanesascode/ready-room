<script setup lang="ts">
import { onMounted, ref } from "vue";

import { useDismiss } from "../shared/useDismiss";

const props = defineProps<{
  title: string | null;
  top: number;
  left: number;
}>();
const emit = defineEmits<{
  go: [];
  change: [];
  remove: [];
  close: [backToText: boolean];
}>();

const root = ref<HTMLElement | null>(null);
const left = ref(props.left);

useDismiss({
  inside: (target) => root.value?.contains(target) ?? false,
  dismiss: (byEscape) => emit("close", byEscape),
});

onMounted(() => {
  const width = root.value?.offsetWidth ?? 0;
  left.value = Math.max(
    12,
    Math.min(props.left, window.innerWidth - width - 12),
  );
});
</script>

<template>
  <div
    ref="root"
    class="link-menu"
    role="menu"
    aria-label="Enlace"
    data-testid="link-menu"
    :style="{ top: `${top + 6}px`, left: `${left}px` }"
  >
    <button
      v-if="title !== null"
      type="button"
      role="menuitem"
      data-testid="link-go"
      @mousedown.prevent
      @click="emit('go')"
    >
      Ir a «{{ title || "Sin título" }}»
    </button>
    <button
      type="button"
      role="menuitem"
      class="link-change"
      data-testid="link-change"
      @mousedown.prevent
      @click="emit('change')"
    >
      Cambiar destino
    </button>
    <button
      type="button"
      role="menuitem"
      class="link-remove"
      data-testid="link-remove"
      @mousedown.prevent
      @click="emit('remove')"
    >
      Quitar enlace
    </button>
  </div>
</template>
