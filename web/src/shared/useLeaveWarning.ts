import { onBeforeUnmount, onMounted } from "vue";

export function useLeaveWarning(hasUnsaved: () => boolean) {
  function warn(event: BeforeUnloadEvent) {
    if (hasUnsaved()) {
      event.preventDefault();
    }
  }

  onMounted(() => window.addEventListener("beforeunload", warn));
  onBeforeUnmount(() => window.removeEventListener("beforeunload", warn));
}
