<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

import { useDismiss } from "../shared/useDismiss";
import { menuPlace, type MenuPlace } from "./menuPlace";
import { PALETTES, type PaletteId } from "./palettes";
import { playPaletteSound } from "./paletteSound";

const palette = defineModel<PaletteId>({ required: true });

const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const place = ref<MenuPlace | null>(null);
const open = computed(() => place.value !== null);

const current = computed(
  () => PALETTES.find(({ id }) => id === palette.value)?.label,
);

function openAt(x: number, y: number) {
  place.value = menuPlace(x, y, window.innerHeight);
  playPaletteSound();
}

function close() {
  const returnsFocus = root.value?.contains(document.activeElement);
  place.value = null;
  if (returnsFocus) {
    trigger.value?.focus();
  }
}

function toggleFromTrigger() {
  if (open.value) {
    close();
    return;
  }
  const box = trigger.value?.getBoundingClientRect();
  if (box) {
    openAt(box.left, box.bottom);
  }
}

const isBar = (event: Event) =>
  (event.target as Element).closest("[data-opens-palette]") !== null;

function keepFocus(event: MouseEvent) {
  if (isBar(event)) {
    event.preventDefault();
  }
}

function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null;
  if (next && !root.value?.contains(next)) {
    place.value = null;
  }
}

function onClick(event: MouseEvent) {
  if (isBar(event)) {
    openAt(event.clientX, event.clientY);
  }
}

function choose(id: PaletteId) {
  close();
  if (id !== palette.value) {
    palette.value = id;
    playPaletteSound();
  }
}

useDismiss({
  open,
  inside: (target) => root.value?.contains(target) ?? false,
  dismiss: (byEscape) => {
    if (byEscape) {
      close();
    } else {
      place.value = null;
    }
  },
});

onMounted(() => {
  document.addEventListener("mousedown", keepFocus);
  document.addEventListener("click", onClick);
  window.addEventListener("resize", close);
});
onBeforeUnmount(() => {
  document.removeEventListener("mousedown", keepFocus);
  document.removeEventListener("click", onClick);
  window.removeEventListener("resize", close);
});
</script>

<template>
  <div ref="root" @focusout="onFocusOut">
    <button
      ref="trigger"
      type="button"
      class="palette-trigger"
      data-testid="palette"
      :aria-label="`Paleta: ${current}`"
      :aria-expanded="open"
      @click="toggleFromTrigger"
    />
    <div
      v-if="place"
      class="palette-menu"
      role="group"
      aria-label="Paletas"
      data-testid="palette-menu"
      :style="place"
      @mousedown.prevent
    >
      <button
        v-for="{ id, label, year } in PALETTES"
        :key="id"
        type="button"
        :data-palette="id"
        :data-testid="`palette-${id}`"
        :aria-pressed="id === palette"
        @click="choose(id)"
      >
        <span class="name"
          >{{ label }}<small>({{ year }})</small></span
        >
        <span class="sample" aria-hidden="true"><i /><i /><i /><i /></span>
      </button>
    </div>
  </div>
</template>
