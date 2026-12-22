<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";

import type { SaveState } from "../api/save";
import type { FormatName, Formats } from "../editor/formats";
import {
  HIGHLIGHT_COLORS,
  paletteVariable,
  type HighlightColor,
} from "../editor/highlightColors";
import type { LinkState, LinkTarget } from "../links/links";
import PiecePicker from "../links/PiecePicker.vue";
import ShipIcon from "../shared/ShipIcon.vue";

defineProps<{
  saveState: SaveState;
  interviewing: boolean;
  formats: Formats;
  link: LinkState;
  linkOpen: boolean;
  linkTargets: LinkTarget[];
  canEditPieces: boolean;
  readAloudSupported: boolean;
  reading: boolean;
  hasVoice: boolean;
}>();

const emit = defineEmits<{
  format: [name: FormatName];
  highlightColor: [color: HighlightColor];
  toggleLink: [];
  linkTo: [id: string];
  closeLink: [backToText: boolean];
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

const FORMAT_BUTTONS: {
  name: FormatName;
  testId: string;
  text: string;
  label: string;
  title: string;
  blocked: string;
}[] = [
  {
    name: "italic",
    testId: "italic",
    text: "K",
    label: "Cursiva",
    title: "Cursiva (Ctrl+I)",
    blocked: "Aquí no se puede poner cursiva",
  },
  {
    name: "bulletList",
    testId: "bullet-list",
    text: "•",
    label: "Lista",
    title: "Lista (Ctrl+Mayús+8)",
    blocked: "Los títulos no pueden ser una lista",
  },
  {
    name: "blockquote",
    testId: "blockquote",
    text: "❝",
    label: "Cita",
    title: "Cita (Ctrl+Mayús+B)",
    blocked: "Los títulos no pueden ser una cita",
  },
  {
    name: "underline",
    testId: "underline",
    text: "S",
    label: "Subrayar",
    title: "Subrayar (Ctrl+U)",
    blocked: "Los títulos no se subrayan",
  },
  {
    name: "highlight",
    testId: "highlight",
    text: "Resaltar",
    label: "Resaltar",
    title: "Resaltar (Ctrl+Mayús+H)",
    blocked: "Resaltar (Ctrl+Mayús+H)",
  },
];

const landingButton = ref<HTMLButtonElement | null>(null);
const colorsOpen = ref(false);
const colorMenu = ref<HTMLElement | null>(null);

function pressFormat(name: FormatName, active: boolean) {
  emit("format", name);
  colorsOpen.value = name === "highlight" && !active;
}

function closeOutside(event: Event) {
  if (!colorMenu.value?.contains(event.target as Node)) {
    colorsOpen.value = false;
  }
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === "Escape") {
    colorsOpen.value = false;
  }
}

watch(colorsOpen, (open) => {
  if (open) {
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
  } else {
    document.removeEventListener("pointerdown", closeOutside);
    document.removeEventListener("keydown", closeOnEscape);
  }
});

onBeforeUnmount(() => (colorsOpen.value = false));

defineExpose({
  focusShip: () => landingButton.value?.focus(),
  closeColors: () => (colorsOpen.value = false),
});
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
      <span
        v-for="button in FORMAT_BUTTONS"
        :key="button.name"
        class="format-wrap"
      >
        <button
          type="button"
          :class="['mode', 'format', `format-${button.name}`]"
          :data-testid="button.testId"
          :aria-label="button.label"
          :aria-pressed="formats[button.name].active"
          :aria-haspopup="button.name === 'highlight' ? 'menu' : undefined"
          :aria-expanded="button.name === 'highlight' ? colorsOpen : undefined"
          :disabled="!formats[button.name].allowed"
          :title="formats[button.name].allowed ? button.title : button.blocked"
          @mousedown.prevent
          @click="pressFormat(button.name, formats[button.name].active)"
        >
          {{ button.text }}
        </button>
        <div
          v-if="button.name === 'highlight' && colorsOpen"
          ref="colorMenu"
          class="color-menu"
          role="menu"
          aria-label="Color del resaltado"
          data-testid="highlight-colors"
        >
          <button
            v-for="color in HIGHLIGHT_COLORS"
            :key="color.name"
            type="button"
            role="menuitem"
            class="swatch"
            :data-testid="`highlight-${color.name}`"
            :aria-label="color.label"
            :title="color.label"
            :style="{ '--swatch': paletteVariable(color.name) }"
            @mousedown.prevent
            @click="emit('highlightColor', color.name)"
          />
        </div>
      </span>
      <span class="format-wrap">
        <button
          type="button"
          class="mode format"
          data-testid="link"
          aria-haspopup="listbox"
          :aria-expanded="linkOpen"
          :disabled="link.blocked !== null"
          :title="link.blocked ?? 'Enlazar a una pieza (Ctrl+K)'"
          @mousedown.prevent
          @click="emit('toggleLink')"
        >
          Enlazar
        </button>
        <PiecePicker
          v-if="linkOpen"
          :targets="linkTargets"
          :replacing="link.replacing"
          @choose="emit('linkTo', $event)"
          @close="emit('closeLink', $event)"
        />
      </span>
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
