<script setup lang="ts">
import { CONTEXT_LABELS, type ContextName } from "./contextTexts";
import type { ContextTexts } from "./useContextTexts";

defineProps<{ names: ContextName[]; texts: ContextTexts }>();
const emit = defineEmits<{ retry: [name: ContextName]; reload: [] }>();
</script>

<template>
  <div
    v-for="name in names"
    :key="name"
    class="warning save-banner"
    role="alert"
    :data-testid="`context-unsaved-${name}`"
  >
    <template v-if="texts[name].saveState === 'conflict'">
      <span>
        «{{ CONTEXT_LABELS[name] }}» cambió en otra pestaña, así que lo que
        escribes aquí ya no se guarda. Tu texto sigue en pantalla, pero si
        recargas lo perderás: cópialo antes.
      </span>
      <button type="button" @click="emit('reload')">Recargar</button>
    </template>
    <template v-else>
      <span>
        No se puede guardar «{{ CONTEXT_LABELS[name] }}». Tu texto sigue aquí;
        reintentando.
      </span>
      <button type="button" @click="emit('retry', name)">Reintentar</button>
    </template>
  </div>
</template>
