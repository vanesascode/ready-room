<script setup lang="ts">
import { ref } from "vue";

const emit = defineEmits<{ open: [] }>();

const button = ref<HTMLButtonElement | null>(null);

defineExpose({ focus: () => button.value?.focus() });
</script>

<template>
  <button
    ref="button"
    type="button"
    class="mode"
    data-testid="open-context"
    title="Contexto, CV y oferta de este guion"
    @click="emit('open')"
  >
    Contexto
  </button>
</template>
