<script setup lang="ts">
import { ref, toRef, watch } from "vue";

import { useDismiss } from "../shared/useDismiss";

const props = defineProps<{
  current: string;
  interviews: string[];
  open: boolean;
}>();
const emit = defineEmits<{ open: []; close: []; choose: [id: string] }>();

const root = ref<HTMLElement | null>(null);
const active = ref(-1);

watch(
  () => props.open,
  () => (active.value = props.interviews.indexOf(props.current)),
);

useDismiss({
  inside: (target) => root.value?.contains(target) ?? false,
  dismiss: () => emit("close"),
  open: toRef(props, "open"),
});

function toggle() {
  if (props.open) {
    emit("close");
  } else {
    emit("open");
  }
}

function onKey(event: KeyboardEvent) {
  if (event.key === "Tab") {
    emit("close");
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!props.open) {
      emit("open");
      return;
    }
    const step = event.key === "ArrowDown" ? 1 : -1;
    active.value = Math.min(
      Math.max(active.value + step, 0),
      props.interviews.length - 1,
    );
  } else if (event.key === "Enter" && props.open) {
    event.preventDefault();
    const id = props.interviews[active.value];
    if (id) {
      emit("choose", id);
    }
  }
}
</script>

<template>
  <div ref="root" class="interview-title">
    <h1 :title="current">
      <button
        type="button"
        role="combobox"
        aria-label="Cambiar de guion"
        aria-haspopup="listbox"
        aria-controls="interview-list"
        :aria-expanded="open"
        :aria-activedescendant="
          open && interviews[active]
            ? `interview-option-${interviews[active]}`
            : undefined
        "
        data-testid="interview-title"
        @click="toggle"
        @keydown="onKey"
      >
        <span>{{ current || "Guiones" }}</span>
      </button>
    </h1>
    <div v-if="open" class="interview-menu">
      <ul
        v-if="interviews.length > 0"
        id="interview-list"
        role="listbox"
        aria-label="Guiones"
      >
        <li
          v-for="(id, index) in interviews"
          :id="`interview-option-${id}`"
          :key="id"
          role="option"
          :aria-selected="index === active"
          :aria-current="id === current ? 'true' : undefined"
          data-testid="interview-option"
          @mousemove="active = index"
          @mousedown.prevent
          @click="emit('choose', id)"
        >
          {{ id }}
        </li>
      </ul>
      <p v-else data-testid="interviews-empty" role="status">
        No hay guiones en la carpeta de datos
      </p>
    </div>
  </div>
</template>
