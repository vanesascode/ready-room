<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

import { fetchHealth } from "./health";
import ScriptDocument from "./ScriptDocument.vue";
import ScriptOutline from "./ScriptOutline.vue";
import { pieceDomId, repeatedIds } from "./pieces";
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

const duplicateIds = computed(() => repeatedIds(script.value?.pieces ?? []));

function goToPiece(id: string) {
  const started = performance.now();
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

onMounted(() => {
  void loadHealth();
  void loadScript();
});
</script>

<template>
  <div class="top">
    <div class="elbow" />
    <h1>Bitácora de la capitana</h1>
    <div class="cap" />
    <div class="bars" aria-hidden="true"><i /><i /><i /></div>
  </div>
  <div class="workspace">
    <aside class="side">
      <div class="label">// esquema</div>
      <ScriptOutline
        v-if="scriptState === 'ready' && script"
        :pieces="script.pieces"
        :active-id="activeId"
        @select="goToPiece"
      />
      <div v-else class="outline" />
      <p v-if="openMs !== null" data-testid="open-time" class="open-time">
        Última apertura de pieza: {{ openMs }} ms (máximo 300)
      </p>
      <div class="ship">
        <div class="rail" aria-hidden="true"><i /><i /></div>
        <b>USS ENTERPRISE</b><span>NCC-1701-D</span>
      </div>
    </aside>
    <main class="text" @scroll="updateActivePiece">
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
        :pieces="script.pieces"
      />
    </main>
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
