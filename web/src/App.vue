<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";

import { fetchHealth } from "./health";
import ScriptDocument from "./ScriptDocument.vue";
import ScriptOutline from "./ScriptOutline.vue";
import { pieceDomId, repeatedIds } from "./pieces";
import { searchPieces } from "./search";
import { fetchScript, ScriptNotFound, type Script } from "./script";

const DEFAULT_INTERVIEW = "ejemplo";
const interviewId =
  new URLSearchParams(window.location.search).get("entrevista") ??
  DEFAULT_INTERVIEW;

const serverStatus = ref<"checking" | "ok" | "down">("checking");
const scriptState = ref<"loading" | "empty" | "ready" | "not-found" | "error">(
  "loading",
);
const script = ref<Script | null>(null);
const activeId = ref<string | null>(null);
const openMs = ref<number | null>(null);
const searchMs = ref<number | null>(null);
const pieceNotFound = ref(false);

const SEARCH_DELAY_MS = 150;
const searchText = ref("");
const searchBody = ref(true);
const appliedQuery = ref("");
let searchTimer: ReturnType<typeof setTimeout> | undefined;
let typedAt = 0;

const messages = {
  checking: "Comprobando el servidor…",
  ok: "Servidor conectado",
  down: "No se puede conectar con el servidor",
};
const message = computed(() => messages[serverStatus.value]);

const scriptMessages = computed(() => ({
  loading: "Cargando guion…",
  empty: "Aún no hay guion. Empieza a escribir.",
  ready: "",
  "not-found": `No existe la entrevista «${interviewId}». Crea los datos de ejemplo con npm run seed:example.`,
  error: "No se puede cargar el guion",
}));

async function loadHealth() {
  try {
    const health = await fetchHealth();
    serverStatus.value = health.status === "ok" ? "ok" : "down";
  } catch {
    serverStatus.value = "down";
  }
}

async function loadScript() {
  try {
    script.value = await fetchScript(interviewId);
    activeId.value = script.value.pieces[0]?.id ?? null;
    scriptState.value = script.value.markdown.trim() === "" ? "empty" : "ready";
  } catch (error) {
    scriptState.value = error instanceof ScriptNotFound ? "not-found" : "error";
  }
}

watch(searchText, (value) => {
  typedAt = performance.now();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    appliedQuery.value = value;
  }, SEARCH_DELAY_MS);
});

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
watch(appliedQuery, async () => {
  await nextTick();
  requestAnimationFrame(() =>
    setTimeout(() => {
      searchMs.value = Math.round(performance.now() - typedAt);
    }, 0),
  );
});

const noResults = computed(
  () => appliedQuery.value.trim() !== "" && results.value.length === 0,
);

watch(results, (found) => {
  if (appliedQuery.value.trim() !== "" && found.length > 0) {
    goToPiece(found[0].id);
  }
});

const duplicateIds = computed(() => repeatedIds(script.value?.pieces ?? []));

function followLink(id: string) {
  if (script.value?.pieces.some((piece) => piece.id === id)) {
    goToPiece(id);
  } else {
    pieceNotFound.value = true;
  }
}

function goToPiece(id: string) {
  const started = performance.now();
  pieceNotFound.value = false;
  activeId.value = id;
  document.getElementById(pieceDomId(id))?.scrollIntoView({ block: "start" });
  requestAnimationFrame(() =>
    setTimeout(() => {
      openMs.value = Math.round(performance.now() - started);
    }, 0),
  );
}

function updateActivePiece(event: Event) {
  const container = event.currentTarget as HTMLElement;
  const top = container.getBoundingClientRect().top + 8;
  let current: string | null = null;
  for (const heading of container.querySelectorAll<HTMLElement>(
    "[data-piece][id]",
  )) {
    if (heading.getBoundingClientRect().top > top) {
      break;
    }
    current = heading.dataset.piece ?? null;
  }
  activeId.value = current ?? script.value?.pieces[0]?.id ?? null;
}

onBeforeUnmount(() => clearTimeout(searchTimer));

onMounted(() => {
  void loadHealth();
  void loadScript();
});
</script>

<template>
  <div class="top">
    <div class="elbow" />
    <h1 :title="interviewId">{{ interviewId }}</h1>
    <div class="cap" />
    <div class="bars" aria-hidden="true"><i /><i /><i /></div>
  </div>
  <div v-if="scriptState === 'ready'" class="search">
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
  </div>
  <div class="workspace">
    <aside class="side">
      <div class="label">// esquema</div>
      <ScriptOutline
        v-if="scriptState === 'ready' && script && results.length > 0"
        :pieces="results"
        :active-id="activeId"
        @select="goToPiece"
      />
      <div v-else class="outline">
        <p
          v-if="scriptState === 'ready' && noResults"
          data-testid="no-results"
          role="status"
          class="no-results"
        >
          No hay piezas con «{{ appliedQuery.trim() }}».
        </p>
      </div>
      <p v-if="openMs !== null" data-testid="open-time" class="open-time">
        Última apertura de pieza: {{ openMs }} ms (máximo 300)
      </p>
      <p v-if="searchMs !== null" data-testid="search-time" class="open-time">
        Última búsqueda: {{ searchMs }} ms (máximo 200)
      </p>
      <div class="rail" aria-hidden="true"><i /><i /></div>
    </aside>
    <main class="text" data-testid="script-scroll" @scroll="updateActivePiece">
      <p data-testid="server-status" class="status" role="status">
        {{ message }}
      </p>
      <p
        v-if="scriptState !== 'ready'"
        data-testid="script-state"
        role="status"
        :data-state="scriptState"
        class="status"
      >
        {{ scriptMessages[scriptState] }}
      </p>
      <p
        v-if="scriptState === 'ready' && duplicateIds.length > 0"
        data-testid="duplicate-ids"
        role="alert"
        class="warning"
      >
        Hay IDs de pieza repetidos ({{ duplicateIds.join(", ") }}). Cada pieza
        debe tener un ID único; el esquema salta siempre a la primera.
      </p>
      <ScriptDocument
        v-if="scriptState === 'ready' && script"
        :markdown="script.markdown"
        @follow-link="followLink"
      />
    </main>
  </div>
  <div
    v-if="pieceNotFound"
    data-testid="piece-not-found"
    role="alert"
    class="warning floating"
  >
    <span>No encuentro esa pieza.</span>
    <button
      type="button"
      data-testid="piece-not-found-close"
      @click="pieceNotFound = false"
    >
      Cerrar
    </button>
  </div>
  <div class="bottom">
    <div class="elbow-b" />
    <div class="row" aria-hidden="true">
      <div class="b1" />
      <div class="b2" />
      <span class="txt">FLOTA ESTELAR / LCARS</span>
      <div class="end" />
    </div>
  </div>
</template>
