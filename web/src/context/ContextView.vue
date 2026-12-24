<script setup lang="ts">
import { onMounted, ref } from "vue";

import type { SaveState } from "../api/save";
import {
  CONTEXT_LABELS,
  CONTEXT_NAMES,
  type ContextName,
} from "./contextTexts";
import type { ContextTexts } from "./useContextTexts";

defineProps<{ texts: ContextTexts }>();
const emit = defineEmits<{
  edit: [name: ContextName, text: string];
  load: [name: ContextName];
  close: [];
}>();
const active = defineModel<ContextName>("active", { required: true });

const tabs = ref<HTMLButtonElement[]>([]);

const placeholders: Record<ContextName, string> = {
  contexto:
    "Pega aquí el contexto de la entrevista: empresa, puesto, quién entrevista…",
  cv: "Pega aquí tu CV…",
  oferta: "Pega aquí la oferta…",
};

const saveMessages: Record<SaveState, string> = {
  idle: "",
  saving: "Guardando…",
  saved: "Guardado",
  error: "No se pudo guardar",
  conflict: "Texto desactualizado",
};

function focusTab(name: ContextName) {
  tabs.value[CONTEXT_NAMES.indexOf(name)]?.focus();
}

function moveTab(step: number) {
  const count = CONTEXT_NAMES.length;
  const index = CONTEXT_NAMES.indexOf(active.value);
  const next = CONTEXT_NAMES[(index + step + count) % count];
  active.value = next;
  focusTab(next);
}

onMounted(() => focusTab(active.value));
</script>

<template>
  <section
    class="context"
    data-testid="context"
    aria-label="Contexto, CV y oferta"
  >
    <div class="search">
      <div class="context-tabs" role="tablist" aria-label="Textos">
        <button
          v-for="name in CONTEXT_NAMES"
          :id="`context-tab-${name}`"
          :key="name"
          ref="tabs"
          type="button"
          role="tab"
          class="mode format"
          :data-testid="`context-tab-${name}`"
          :aria-selected="name === active"
          :aria-controls="`context-panel-${name}`"
          :tabindex="name === active ? 0 : -1"
          @click="active = name"
          @keydown.left.prevent="moveTab(-1)"
          @keydown.right.prevent="moveTab(1)"
        >
          {{ CONTEXT_LABELS[name] }}
        </button>
      </div>
      <span
        v-if="texts[active].saveState !== 'idle'"
        class="save-status"
        data-testid="context-save-status"
        :data-state="texts[active].saveState"
        role="status"
      >
        {{ saveMessages[texts[active].saveState] }}
      </span>
      <button
        type="button"
        class="mode"
        data-testid="context-close"
        @click="emit('close')"
      >
        Volver al guion
      </button>
    </div>
    <div
      v-for="name in CONTEXT_NAMES"
      v-show="name === active"
      :id="`context-panel-${name}`"
      :key="name"
      class="context-panel"
      role="tabpanel"
      :aria-labelledby="`context-tab-${name}`"
    >
      <textarea
        v-if="texts[name].loadState === 'ready'"
        :value="texts[name].text"
        :placeholder="placeholders[name]"
        :aria-label="CONTEXT_LABELS[name]"
        :data-testid="`context-text-${name}`"
        @input="
          emit('edit', name, ($event.target as HTMLTextAreaElement).value)
        "
      />
      <p
        v-else-if="texts[name].loadState === 'loading'"
        class="status"
        role="status"
      >
        Cargando…
      </p>
      <div
        v-else
        class="warning save-banner"
        role="alert"
        :data-testid="`context-load-error-${name}`"
      >
        <span>
          No se puede cargar «{{ CONTEXT_LABELS[name] }}». Comprueba que el
          servidor está en marcha y que el fichero {{ name }}.md está guardado
          en UTF-8.
        </span>
        <button type="button" @click="emit('load', name)">Reintentar</button>
      </div>
    </div>
  </section>
</template>
