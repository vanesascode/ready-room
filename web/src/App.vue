<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";

import ConfirmDialog from "./shared/ConfirmDialog.vue";
import { fetchHealth } from "./api/health";
import type { Rejection } from "./editor/pieceGuard";
import ScriptDocument, { type Formats } from "./editor/ScriptDocument.vue";
import ScriptOutline from "./outline/ScriptOutline.vue";
import ShipIcon from "./shared/ShipIcon.vue";
import { pieceDomId, PREAMBLE_ID, repeatedIds } from "./pieces/pieces";
import {
  canReadAloud,
  createReader,
  localSpanishVoice,
} from "./read-aloud/readAloud";
import { hasPreamble, searchPieces } from "./search/search";
import { createSaver, type Saver, type SaveState } from "./api/save";
import {
  fetchScript,
  saveScript,
  ScriptNotFound,
  type Script,
} from "./api/script";

const DEFAULT_INTERVIEW = "demo";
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
const rejection = ref<Rejection | null>(null);
const notice = ref<string | null>(null);
const pendingDelete = ref<{ id: string; title: string; links: number } | null>(
  null,
);
const pendingMerge = ref<{ id: string; title: string; links: number } | null>(
  null,
);
const formats = ref<Formats>({
  underline: { active: false, allowed: false },
  highlight: { active: false, allowed: false },
});
const interviewing = ref(false);
const editing = computed(() => !interviewing.value);
const takeoffButton = ref<HTMLButtonElement | null>(null);
const landingButton = ref<HTMLButtonElement | null>(null);
const saveState = ref<SaveState>("idle");
const scriptDocument = ref<InstanceType<typeof ScriptDocument> | null>(null);
let saver: Saver | null = null;

const readAloudSupported = canReadAloud();
const reading = ref(false);
const hasVoice = ref(readAloudSupported && localSpanishVoice() !== null);
if (readAloudSupported) {
  window.speechSynthesis.onvoiceschanged = () => {
    hasVoice.value = localSpanishVoice() !== null;
  };
}
const reader = readAloudSupported
  ? createReader(() => (reading.value = false))
  : null;

function toggleReading() {
  if (reading.value) {
    reader?.stop();
    reading.value = false;
    return;
  }
  const first = script.value?.pieces[0]?.id;
  const from = activeId.value === first ? null : activeId.value;
  const items = scriptDocument.value?.speechItems(from) ?? [];
  if (reader && items.length > 0) {
    reading.value = true;
    reader.start(items);
  }
}

async function setInterviewing(on: boolean) {
  if (on) {
    reader?.stop();
    reading.value = false;
  }
  interviewing.value = on;
  await nextTick();
  (on ? landingButton : takeoffButton).value?.focus();
}

const saveMessages: Record<Exclude<SaveState, "idle">, string> = {
  saving: "Guardando…",
  saved: "Guardado",
  error: "No se pudo guardar",
  conflict: "Guion desactualizado",
};

const canEditPieces = computed(
  () =>
    editing.value &&
    saveState.value !== "conflict" &&
    saveState.value !== "error",
);

const deleteMessage = computed(() => {
  const links = pendingDelete.value?.links ?? 0;
  if (links === 0) {
    return "Ninguna pieza la enlaza. ¿Borrarla?";
  }
  const count = links === 1 ? "1 pieza" : `${links} piezas`;
  return `Está enlazada desde ${count}. Los enlaces quedarán rotos. ¿Borrarla?`;
});

const mergeMessage = computed(() => {
  const links = pendingMerge.value?.links ?? 0;
  const count = links === 1 ? "1 pieza" : `${links} piezas`;
  return `Si quitas el título, el texto de la pieza pasa a la pieza de arriba y no se pierde. Pero otras ${count === "1 pieza" ? "1 pieza la enlaza" : count.replace("piezas", "piezas la enlazan")}: esos enlaces quedarán rotos. ¿Quitar el título?`;
});

const rejectionMessages: Record<Rejection, string> = {
  create: "No puedes empezar una línea así: las piezas se crean con «+ Pieza».",
  change:
    "Ese cambio rompería la pieza y no se ha hecho. Escribe solo el título.",
};

function reload() {
  window.location.reload();
}

function warnBeforeLeaving(event: BeforeUnloadEvent) {
  if (saver?.hasUnsaved()) {
    event.preventDefault();
  }
}

const SEARCH_DELAY_MS = 150;
const searchText = ref("");
const searchBody = ref(true);
const appliedQuery = ref("");
let searchTimer: ReturnType<typeof setTimeout> | undefined;
let searchStartedAt = 0;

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
  "not-found": `No existe la entrevista «${interviewId}». Crea su carpeta con un guion.md en la carpeta de datos, o crea la entrevista «ejemplo» con npm run seed:example y abre ?entrevista=ejemplo.`,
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
    saver = createSaver({
      send: (markdown, revision, backup) =>
        saveScript(interviewId, markdown, revision, backup),
      getMarkdown: () => scriptDocument.value?.getMarkdown() ?? null,
      revision: script.value.revision,
      onState: (state) => (saveState.value = state),
      onSaved: (markdown, reply) => {
        script.value = {
          markdown,
          pieces: reply.pieces,
          revision: reply.revision,
        };
      },
    });
  } catch (error) {
    scriptState.value = error instanceof ScriptNotFound ? "not-found" : "error";
  }
}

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

const noResults = computed(
  () => appliedQuery.value.trim() !== "" && results.value.length === 0,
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
    appliedQuery.value.trim() !== "" &&
    found.length > 0 &&
    !found.some((piece) => piece.id === activeId.value)
  ) {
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

const reorderable = computed(
  () => canEditPieces.value && appliedQuery.value.trim() === "",
);

async function afterMove(id: string) {
  await saver?.saveNow();
  await nextTick();
  goToPiece(id);
}

function movePieceTo(id: string, beforeId: string | null) {
  if (reorderable.value && scriptDocument.value?.movePiece(id, beforeId)) {
    void afterMove(id);
  }
}

function movePieceBy(id: string, step: -1 | 1) {
  if (reorderable.value && scriptDocument.value?.movePieceBy(id, step)) {
    void afterMove(id);
  }
}

async function addNewPiece() {
  const id = scriptDocument.value?.addPiece(activeId.value, "Nueva pieza");
  if (!id) {
    return;
  }
  activeId.value = id;
  await saver?.saveNow();
}

function askToDelete() {
  const id = activeId.value;
  const info = id ? scriptDocument.value?.pieceInfo(id) : null;
  if (!id || !info) {
    return;
  }
  if (info.pieces === 1) {
    notice.value = "No se puede borrar la única pieza del guion.";
    return;
  }
  pendingDelete.value = {
    id,
    title: info.title === "" ? "Sin título" : info.title,
    links: info.links,
  };
}

async function deleteConfirmed() {
  const target = pendingDelete.value;
  pendingDelete.value = null;
  if (!target || !saver) {
    return;
  }
  await saver.saveNow();
  if (saver.hasUnsaved()) {
    notice.value =
      "No se ha borrado nada: antes hay que guardar el guion y no se ha podido. Tu texto sigue aquí.";
    return;
  }
  const openId = scriptDocument.value?.removePiece(target.id);
  if (!openId) {
    return;
  }
  await nextTick();
  goToPiece(openId);
  await saver.saveNow(true);
}

function askToMerge(id: string, title: string, links: number) {
  pendingMerge.value = { id, title, links };
}

function cancelMerge() {
  const target = pendingMerge.value;
  pendingMerge.value = null;
  if (target) {
    scriptDocument.value?.restoreTitle(target.id, target.title);
  }
}

async function mergeConfirmed() {
  const target = pendingMerge.value;
  if (!target || !saver) {
    return;
  }
  await saver.saveNow();
  if (saver.hasUnsaved()) {
    cancelMerge();
    notice.value =
      "No se ha quitado nada: antes hay que guardar el guion y no se ha podido. Tu texto sigue aquí.";
    return;
  }
  pendingMerge.value = null;
  scriptDocument.value?.confirmMerge(target.id);
  await saver.saveNow(true);
}

function goToPiece(id: string) {
  const started = performance.now();
  scriptDocument.value?.forgetCursor();
  pieceNotFound.value = false;
  activeId.value = id;
  if (id === PREAMBLE_ID) {
    const container = document.querySelector<HTMLElement>(
      "[data-testid=script-scroll]",
    );
    if (container) {
      container.scrollTop = 0;
    }
  } else {
    document.getElementById(pieceDomId(id))?.scrollIntoView({ block: "start" });
  }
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
  activeId.value =
    current ??
    (script.value && hasPreamble(script.value.markdown)
      ? PREAMBLE_ID
      : (script.value?.pieces[0]?.id ?? null));
}

onBeforeUnmount(() => {
  clearTimeout(searchTimer);
  reader?.stop();
  saver?.dispose();
  window.removeEventListener("beforeunload", warnBeforeLeaving);
});

onMounted(() => {
  window.addEventListener("beforeunload", warnBeforeLeaving);
  void loadHealth();
  void loadScript();
});
</script>

<template>
  <div v-if="!interviewing" class="top" data-testid="top-bar">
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
    <span
      v-if="saveState !== 'idle' && !interviewing"
      class="save-status"
      data-testid="save-status"
      :data-state="saveState"
      role="status"
    >
      {{ saveMessages[saveState] }}
    </span>
    <button
      v-if="editing"
      type="button"
      class="mode format"
      data-testid="underline"
      :aria-pressed="formats.underline.active"
      :disabled="!formats.underline.allowed"
      :title="
        formats.underline.allowed
          ? 'Subrayar (Ctrl+U)'
          : 'Los títulos no se subrayan'
      "
      @mousedown.prevent
      @click="scriptDocument?.toggleUnderline()"
    >
      Subrayar
    </button>
    <button
      v-if="editing"
      type="button"
      class="mode format"
      data-testid="highlight"
      :aria-pressed="formats.highlight.active"
      :disabled="!formats.highlight.allowed"
      title="Resaltar (Ctrl+Mayús+H)"
      @mousedown.prevent
      @click="scriptDocument?.toggleHighlight()"
    >
      Resaltar
    </button>
    <button
      v-if="editing"
      type="button"
      class="mode danger"
      data-testid="delete-piece"
      :disabled="!canEditPieces"
      title="Borrar la pieza abierta"
      @click="askToDelete"
    >
      Borrar pieza
    </button>
    <button
      v-if="interviewing"
      ref="landingButton"
      type="button"
      class="ship"
      data-testid="interview-end"
      aria-label="Salir del modo entrevista"
      title="Salir del modo entrevista"
      @click="setInterviewing(false)"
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
      @click="toggleReading"
    >
      {{ reading ? "Parar" : "Leer" }}
    </button>
  </div>
  <div
    v-if="saveState === 'error'"
    class="warning save-banner"
    data-testid="save-banner"
    role="alert"
  >
    <span>
      No se puede guardar: el servidor no responde. Lo que escribas ahora no
      queda guardado hasta que vuelva. Tu texto sigue aquí; reintentando.
    </span>
    <button type="button" data-testid="save-retry" @click="saver?.retryNow()">
      Reintentar
    </button>
  </div>
  <div
    v-if="saveState === 'conflict'"
    class="warning save-banner"
    data-testid="save-conflict"
    role="alert"
  >
    <span>
      Este guion cambió en otra pestaña, así que lo que escribes aquí ya no se
      guarda. Tu texto sigue en pantalla, pero si recargas lo perderás.
    </span>
    <button type="button" data-testid="save-reload" @click="reload()">
      Recargar
    </button>
  </div>
  <div class="workspace">
    <aside class="side">
      <div class="label">// esquema</div>
      <ScriptOutline
        v-if="scriptState === 'ready' && script && results.length > 0"
        :pieces="results"
        :active-id="activeId"
        :reorderable="reorderable"
        @select="goToPiece"
        @move="movePieceTo"
        @move-by="movePieceBy"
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
      <button
        v-if="editing"
        type="button"
        class="add-piece"
        data-testid="add-piece"
        :disabled="!canEditPieces"
        title="Añade una pieza debajo de la abierta"
        @click="addNewPiece"
      >
        + Pieza
      </button>
      <p
        v-if="openMs !== null && !interviewing"
        data-testid="open-time"
        class="open-time"
      >
        Última apertura de pieza: {{ openMs }} ms (máximo 300)
      </p>
      <p
        v-if="searchMs !== null && !interviewing"
        data-testid="search-time"
        class="open-time"
      >
        Última búsqueda: {{ searchMs }} ms (máximo 200)
      </p>
      <div class="rail" aria-hidden="true"><i /><i /></div>
    </aside>
    <main class="text" data-testid="script-scroll" @scroll="updateActivePiece">
      <p
        v-if="serverStatus === 'down'"
        data-testid="server-status"
        class="status"
        role="status"
      >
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
        ref="scriptDocument"
        :markdown="script.markdown"
        :editable="editing"
        @follow-link="followLink"
        @edited="
          rejection = null;
          saver?.edited();
        "
        @rejected="rejection = $event"
        @merge-ask="askToMerge"
        @formats="formats = $event"
      />
    </main>
  </div>
  <div
    v-if="rejection"
    data-testid="edit-rejected"
    role="alert"
    class="warning floating"
  >
    <span>{{ rejectionMessages[rejection] }}</span>
    <button
      type="button"
      data-testid="edit-rejected-close"
      @click="rejection = null"
    >
      Cerrar
    </button>
  </div>
  <div v-if="notice" data-testid="notice" role="alert" class="warning floating">
    <span>{{ notice }}</span>
    <button type="button" data-testid="notice-close" @click="notice = null">
      Cerrar
    </button>
  </div>
  <ConfirmDialog
    v-if="pendingDelete"
    :title="`¿Borrar «${pendingDelete.title}»?`"
    :message="deleteMessage"
    confirm-label="Borrar"
    cancel-label="Cancelar"
    @confirm="deleteConfirmed"
    @cancel="pendingDelete = null"
  />
  <ConfirmDialog
    v-if="pendingMerge"
    :title="`¿Quitar el título «${pendingMerge.title}»?`"
    :message="mergeMessage"
    confirm-label="Quitar título"
    cancel-label="Recuperar título"
    @confirm="mergeConfirmed"
    @cancel="cancelMerge"
  />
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
  <div v-if="!interviewing" class="bottom" data-testid="bottom-bar">
    <div class="elbow-b" />
    <div class="row">
      <div class="b1" aria-hidden="true" />
      <div class="b2" aria-hidden="true" />
      <span class="txt" aria-hidden="true">FLOTA ESTELAR / LCARS</span>
      <button
        v-if="scriptState === 'ready'"
        ref="takeoffButton"
        type="button"
        class="ship"
        data-testid="interview-start"
        aria-label="Modo entrevista"
        title="Modo entrevista: deja solo lo imprescindible"
        @click="setInterviewing(true)"
      >
        <ShipIcon :landing="false" />
      </button>
      <div class="end" aria-hidden="true" />
    </div>
  </div>
</template>
