<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";

import { filterTargets, type LinkTarget } from "./links";

const props = defineProps<{ targets: LinkTarget[]; replacing: boolean }>();
const emit = defineEmits<{ choose: [id: string] }>();

const input = ref<HTMLInputElement | null>(null);
const query = ref("");
const active = ref(-1);
const shown = computed(() => filterTargets(props.targets, query.value));

watch(query, () => (active.value = query.value.trim() ? 0 : -1));

function onKey(event: KeyboardEvent) {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    active.value = Math.min(
      Math.max(active.value + step, 0),
      shown.value.length - 1,
    );
  } else if (event.key === "Enter") {
    event.preventDefault();
    const target = shown.value[active.value];
    if (target) {
      emit("choose", target.id);
    }
  }
}

onMounted(() => input.value?.focus());
</script>

<template>
  <div class="piece-picker" data-testid="piece-picker">
    <p
      v-if="replacing"
      class="picker-note picker-replace"
      data-testid="piece-picker-replace"
    >
      Reemplazar enlace
    </p>
    <input
      ref="input"
      v-model="query"
      type="search"
      role="combobox"
      aria-label="Buscar la pieza de destino"
      aria-expanded="true"
      aria-controls="piece-picker-list"
      :aria-activedescendant="
        shown[active] ? `piece-option-${shown[active].id}` : undefined
      "
      placeholder="Busca una pieza…"
      data-testid="piece-picker-search"
      @keydown="onKey"
    />
    <ul
      v-if="shown.length > 0"
      id="piece-picker-list"
      role="listbox"
      aria-label="Piezas"
    >
      <li
        v-for="(target, index) in shown"
        :id="`piece-option-${target.id}`"
        :key="target.id"
        role="option"
        :aria-selected="index === active"
        data-testid="piece-option"
        @mousedown.prevent
        @click="emit('choose', target.id)"
      >
        {{ target.title || "Sin título" }}
      </li>
    </ul>
    <p
      v-else
      class="picker-note"
      data-testid="piece-picker-empty"
      role="status"
    >
      {{
        targets.length === 0
          ? "No hay piezas a las que enlazar"
          : `Ninguna pieza con «${query.trim()}»`
      }}
    </p>
  </div>
</template>
