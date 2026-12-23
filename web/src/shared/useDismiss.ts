import { onBeforeUnmount, onMounted, watch, type Ref } from "vue";

export function useDismiss(options: {
  inside: (target: Node) => boolean;
  dismiss: (byEscape: boolean) => void;
  open?: Ref<boolean>;
}) {
  function onPointerDown(event: Event) {
    if (!options.inside(event.target as Node)) {
      options.dismiss(false);
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      options.dismiss(true);
    }
  }

  function listen(on: boolean) {
    if (on) {
      document.addEventListener("pointerdown", onPointerDown);
      document.addEventListener("keydown", onKeyDown);
    } else {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    }
  }

  if (options.open) {
    watch(options.open, listen, { immediate: true });
  } else {
    onMounted(() => listen(true));
  }
  onBeforeUnmount(() => listen(false));
}
