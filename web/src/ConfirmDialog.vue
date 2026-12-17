<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

defineProps<{
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
}>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();

const cancelButton = ref<HTMLButtonElement | null>(null);
const confirmButton = ref<HTMLButtonElement | null>(null);

const backdrop = ref<HTMLElement | null>(null);
const opener = document.activeElement as HTMLElement | null;
const inerted: Element[] = [];

onMounted(() => {
  cancelButton.value?.focus();
  document.addEventListener("keydown", onKeydown);
  for (const sibling of backdrop.value?.parentElement?.children ?? []) {
    if (sibling !== backdrop.value && !sibling.hasAttribute("inert")) {
      sibling.setAttribute("inert", "");
      inerted.push(sibling);
    }
  }
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKeydown);
  inerted.forEach((element) => element.removeAttribute("inert"));
  if (opener?.isConnected) {
    opener.focus();
  }
});

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    emit("cancel");
    return;
  }
  if (event.key !== "Tab") {
    return;
  }
  const active = document.activeElement;
  if (event.shiftKey && active === cancelButton.value) {
    event.preventDefault();
    confirmButton.value?.focus();
  } else if (!event.shiftKey && active === confirmButton.value) {
    event.preventDefault();
    cancelButton.value?.focus();
  }
}
</script>

<template>
  <div ref="backdrop" class="dialog-backdrop">
    <div
      class="dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      aria-describedby="dialog-message"
      data-testid="confirm-dialog"
    >
      <h2 id="dialog-title">{{ title }}</h2>
      <p id="dialog-message">{{ message }}</p>
      <div class="actions">
        <button
          ref="cancelButton"
          type="button"
          data-testid="confirm-cancel"
          @click="emit('cancel')"
        >
          {{ cancelLabel }}
        </button>
        <button
          ref="confirmButton"
          type="button"
          class="danger"
          data-testid="confirm-accept"
          @click="emit('confirm')"
        >
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>
