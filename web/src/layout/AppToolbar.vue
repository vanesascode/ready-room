<script setup lang="ts">
import { onBeforeUnmount, ref, toRef } from "vue";

import type { SaveState } from "../api/save";
import ContextButton from "../context/ContextButton.vue";
import type { FormatName, Formats } from "../editor/formats";
import {
  HIGHLIGHT_COLORS,
  highlightVariable,
  type HighlightColor,
} from "../editor/highlightColors";
import type { LinkState, LinkTarget } from "../links/links";
import PiecePicker from "../links/PiecePicker.vue";
import ShipIcon from "../shared/ShipIcon.vue";
import ToolIcon from "../shared/ToolIcon.vue";
import { useDismiss } from "../shared/useDismiss";

const props = defineProps<{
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
  openContext: [];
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
const contextButton = ref<InstanceType<typeof ContextButton> | null>(null);
const colorsOpen = ref(false);
const colorMenu = ref<HTMLElement | null>(null);
const linkWrap = ref<HTMLElement | null>(null);

function pressFormat(name: FormatName, active: boolean) {
  emit("format", name);
  colorsOpen.value = name === "highlight" && !active;
}

useDismiss({
  open: colorsOpen,
  inside: (target) => colorMenu.value?.contains(target) ?? false,
  dismiss: () => (colorsOpen.value = false),
});

useDismiss({
  open: toRef(props, "linkOpen"),
  inside: (target) => linkWrap.value?.contains(target) ?? false,
  dismiss: (byEscape) => emit("closeLink", byEscape),
});

onBeforeUnmount(() => (colorsOpen.value = false));

defineExpose({
  focusShip: () => landingButton.value?.focus(),
  focusContext: () => contextButton.value?.focus(),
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
          <template v-if="button.name === 'highlight'">
            <ToolIcon name="highlight" />
            <span class="visually-hidden">{{ button.text }}</span>
          </template>
          <template v-else>{{ button.text }}</template>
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
            :style="{ '--swatch': highlightVariable(color.name) }"
            @mousedown.prevent
            @click="emit('highlightColor', color.name)"
          />
        </div>
      </span>
      <span ref="linkWrap" class="format-wrap">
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
          <ToolIcon name="link" />
          <span class="visually-hidden">Enlazar</span>
        </button>
        <PiecePicker
          v-if="linkOpen"
          :targets="linkTargets"
          :replacing="link.replacing"
          @choose="emit('linkTo', $event)"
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
        <ToolIcon name="delete" />
        <span class="visually-hidden">Borrar pieza</span>
      </button>
      <ContextButton ref="contextButton" @open="emit('openContext')" />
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
