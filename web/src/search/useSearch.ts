import { computed, nextTick, onBeforeUnmount, ref, watch, type Ref } from "vue";

import type { Script } from "../api/script";
import { searchPieces } from "./search";

const SEARCH_DELAY_MS = 150;

export function useSearch(
  script: Ref<Script | null>,
  activeId: Ref<string | null>,
  goToPiece: (id: string) => void,
) {
  const searchText = ref("");
  const searchBody = ref(true);
  const appliedQuery = ref("");
  const searchMs = ref<number | null>(null);
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  let searchStartedAt = 0;

  watch(searchText, (value) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchStartedAt = performance.now();
      appliedQuery.value = value;
    }, SEARCH_DELAY_MS);
  });

  watch(
    searchBody,
    () => {
      searchStartedAt = performance.now();
    },
    { flush: "sync" },
  );

  const results = computed(() =>
    script.value
      ? searchPieces(
          script.value.markdown,
          script.value.pieces,
          appliedQuery.value,
          searchBody.value ? "titles+body" : "titles",
        )
      : [],
  );

  watch([appliedQuery, searchBody], async () => {
    await nextTick();
    requestAnimationFrame(() =>
      setTimeout(() => {
        searchMs.value = Math.round(performance.now() - searchStartedAt);
      }, 0),
    );
  });

  const searching = computed(() => appliedQuery.value.trim() !== "");
  const noResults = computed(
    () => searching.value && results.value.length === 0,
  );

  watch(
    () => appliedQuery.value.trim(),
    (query) => {
      if (query !== "" && results.value.length > 0) {
        goToPiece(results.value[0].id);
      }
    },
  );

  watch(searchBody, () => {
    const found = results.value;
    if (
      searching.value &&
      found.length > 0 &&
      !found.some((piece) => piece.id === activeId.value)
    ) {
      goToPiece(found[0].id);
    }
  });

  onBeforeUnmount(() => clearTimeout(searchTimer));

  return {
    searchText,
    searchBody,
    appliedQuery,
    searchMs,
    results,
    searching,
    noResults,
  };
}
