<script setup lang="ts">
import { ref } from "vue";

import type { SaveState } from "../api/save";
import type { Formats } from "../editor/ScriptDocument.vue";
import ShipIcon from "../shared/ShipIcon.vue";

defineProps<{
  saveState: SaveState;
  interviewing: boolean;
  formats: Formats;
  canEditPieces: boolean;
  readAloudSupported: boolean;
  reading: boolean;
  hasVoice: boolean;
}>();

const emit = defineEmits<{
  underline: [];
  highlight: [];
  deletePiece: [];
  land: [];
  toggleReading: [];
}>();

const searchText = defineModel<string>("searchText", { required: true });
const searchBody = defineModel<boolean>("searchBody", { required: true });

const saveMessages: Record<Exclude<SaveState, "idle">, string> = {
  saving: "Guardando…",
  saved: "Guardado",
  error: "No se pudo guardar",
  conflict: "Guion desactualizado",
};

const landingButton = ref<HTMLButtonElement | null>(null);

defineExpose({ focusShip: () => landingButton.value?.focus() });
</script>

<template>
  <div class="search">
    <input
      v-model="searchText"
      type="search"
      placeholder="Buscar en el guion…"
      aria-label="Buscar"
      data-testid="search"
    />
    <label class="scope">
      <input v-model="searchBody" type="checkbox" data-testid="search-body" />
      esquema y texto
    </label>
    <span
      v-if="saveState !== 'idle' && !interviewing"
      class="save-status"
      data-testid="save-status"
      :data-state="saveState"
      role="status"
    >
      {{ saveMessages[saveState] }}
    </span>
    <template v-if="!interviewing">
      <button
        type="button"
        class="mode format"
        data-testid="underline"
        :aria-pressed="formats.underline.active"
        :disabled="!formats.underline.allowed"
        :title="
          formats.underline.allowed
            ? 'Subrayar (Ctrl+U)'
            : 'Los títulos no se subrayan'
        "
        @mousedown.prevent
        @click="emit('underline')"
      >
        Subrayar
      </button>
      <button
        type="button"
        class="mode format"
        data-testid="highlight"
        :aria-pressed="formats.highlight.active"
        :disabled="!formats.highlight.allowed"
        title="Resaltar (Ctrl+Mayús+H)"
        @mousedown.prevent
        @click="emit('highlight')"
      >
        Resaltar
      </button>
      <button
        type="button"
        class="mode danger"
        data-testid="delete-piece"
        :disabled="!canEditPieces"
        title="Borrar la pieza abierta"
        @click="emit('deletePiece')"
      >
        Borrar pieza
      </button>
    </template>
    <button
      v-if="interviewing"
      ref="landingButton"
      type="button"
      class="ship"
      data-testid="interview-end"
      aria-label="Salir del modo entrevista"
      title="Salir del modo entrevista"
      @click="emit('land')"
    >
      <ShipIcon landing />
    </button>
    <button
      v-else-if="readAloudSupported"
      type="button"
      class="mode"
      data-testid="read-aloud"
      :aria-pressed="reading"
      :disabled="!hasVoice"
      :title="
        !hasVoice
          ? 'No hay voz española instalada en este equipo'
          : reading
            ? 'Parar la lectura'
            : 'Leer el guion en voz alta'
      "
      @click="emit('toggleReading')"
    >
      {{ reading ? "Parar" : "Leer" }}
    </button>
  </div>
</template>
