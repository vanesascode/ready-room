import { ref, watch } from "vue";

import { savedPalette, savePalette } from "./palettes";

export function usePalette() {
  const palette = ref(savedPalette());

  watch(
    palette,
    (id) => {
      document.documentElement.dataset.palette = id;
    },
    { immediate: true, flush: "sync" },
  );
  watch(palette, savePalette);

  return { palette };
}
