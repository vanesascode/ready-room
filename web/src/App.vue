<script setup lang="ts">
import { computed, nextTick, ref } from "vue";

import AiStrip from "./ai/AiStrip.vue";
import { useAi } from "./ai/useAi";
import { useScript } from "./api/useScript";
import ContextButton from "./context/ContextButton.vue";
import ContextNotices from "./context/ContextNotices.vue";
import ContextView from "./context/ContextView.vue";
import { useContextTexts } from "./context/useContextTexts";
import type { Rejection } from "./editor/pieceGuard";
import { noFormats, type Formats } from "./editor/formats";
import ScriptDocument from "./editor/ScriptDocument.vue";
import { useInterviewMode } from "./interview/useInterviewMode";
import InterviewTitle from "./interviews/InterviewTitle.vue";
import { useInterviewSwitch } from "./interviews/useInterviewSwitch";
import AppBottomBar from "./layout/AppBottomBar.vue";
import AppNotices from "./layout/AppNotices.vue";
import AppToolbar from "./layout/AppToolbar.vue";
import LinkMenu from "./links/LinkMenu.vue";
import { useLinks } from "./links/useLinks";
import ScriptOutline from "./outline/ScriptOutline.vue";
import { useOutlineNavigation } from "./outline/useOutlineNavigation";
import PaletteMenu from "./palettes/PaletteMenu.vue";
import { usePalette } from "./palettes/usePalette";
import { repeatedIds } from "./pieces/pieces";
import { usePieceActions } from "./pieces/usePieceActions";
import { useReadAloud } from "./read-aloud/useReadAloud";
import { useSearch } from "./search/useSearch";
import ConfirmDialog from "./shared/ConfirmDialog.vue";

const scriptDocument = ref<InstanceType<typeof ScriptDocument> | null>(null);
const toolbar = ref<InstanceType<typeof AppToolbar> | null>(null);
const emptyScriptContext = ref<InstanceType<typeof ContextButton> | null>(null);
const bottomBar = ref<InstanceType<typeof AppBottomBar> | null>(null);
const formats = ref<Formats>(noFormats());
const rejection = ref<Rejection | null>(null);
const { palette } = usePalette();

const {
  interviewId,
  serverStatus,
  scriptState,
  script,
  saveState,
  saver,
  reload,
} = useScript(() => scriptDocument.value?.getMarkdown() ?? null);

const {
  activeId,
  openMs,
  pieceNotFound,
  goToPiece,
  openPiece,
  followLink,
  updateActivePiece,
} = useOutlineNavigation(
  interviewId,
  script,
  () => scriptDocument.value?.forgetCursor(),
  (id) => scriptDocument.value?.hasPiece(id) ?? false,
);

const {
  searchText,
  searchBody,
  appliedQuery,
  searchMs,
  results,
  searching,
  noResults,
} = useSearch(script, activeId, openPiece);

const {
  supported: readAloudSupported,
  reading,
  hasVoice,
  toggleReading,
  stopReading,
} = useReadAloud({
  script,
  activeId,
  speechItems: (from) => scriptDocument.value?.speechItems(from) ?? [],
});

const {
  contextOpen,
  activeContext,
  contextTexts,
  unsavedContexts,
  contextSavers,
  openContext,
  closeContext,
  loadContext,
  editContext,
  retryContext,
} = useContextTexts(interviewId);

const { interviewing, editing, setInterviewing } = useInterviewMode({
  onTakeoff() {
    stopReading();
    closeContext();
  },
  focusUndoButton: (on) => (on ? toolbar : bottomBar).value?.focusShip(),
});

const {
  notice,
  pendingDelete,
  pendingMerge,
  canEditPieces,
  reorderable,
  deleteMessage,
  mergeMessage,
  movePieceTo,
  movePieceBy,
  addNewPiece,
  askToDelete,
  deleteConfirmed,
  askToMerge,
  cancelMerge,
  mergeConfirmed,
} = usePieceActions({
  scriptDocument,
  saver,
  saveState,
  editing,
  searching,
  activeId,
  goToPiece,
});

const { aiStatus, aiProblem, retryAi, toggleAi } = useAi(notice);

const {
  interviews,
  interviewsOpen,
  openInterviews,
  closeInterviews,
  chooseInterview,
} = useInterviewSwitch({
  interviewId,
  savers: () => [...(saver.value ? [saver.value] : []), ...contextSavers()],
  notice,
});

const {
  link,
  setLinkState,
  linkOpen,
  targets: linkTargets,
  openLinkPicker,
  toggleLinkPicker,
  chooseTarget,
  closeLinkPicker,
  linkMenu,
  openLinkMenu,
  hideLinkMenu,
  closeLinkMenu,
  goToLinkedPiece,
  changeLinkTarget,
  removeLink,
} = useLinks({ scriptDocument, notice, editing, followLink });

const serverMessages = {
  checking: "Comprobando el servidor…",
  ok: "Servidor conectado",
  down: "No se puede conectar con el servidor",
};

const scriptMessages = computed(() => ({
  loading: "Cargando guion…",
  empty: "Aún no hay guion. Empieza a escribir.",
  ready: "",
  "not-found": `No existe la entrevista «${interviewId.value}». Elige otro guion en el título, crea su carpeta con un guion.md en la carpeta de datos, o crea la entrevista «ejemplo» con npm run seed:example y abre ?entrevista=ejemplo.`,
  "no-interviews":
    "Aún no hay guiones. Crea una carpeta con un guion.md en la carpeta de datos, o crea la entrevista «ejemplo» con npm run seed:example, y recarga la página.",
  error: "No se puede cargar el guion",
}));

const duplicateIds = computed(() => repeatedIds(script.value?.pieces ?? []));

function showFormats(state: Formats) {
  formats.value = state;
  toolbar.value?.closeColors();
}

function showContext() {
  stopReading();
  hideLinkMenu();
  closeLinkPicker(false);
  openContext();
}

async function backToScript() {
  closeContext();
  await nextTick();
  toolbar.value?.focusContext();
  emptyScriptContext.value?.focus();
}

function onEdited() {
  rejection.value = null;
  hideLinkMenu();
  saver.value?.edited();
}
</script>

<template>
  <div v-if="!interviewing" class="top" data-testid="top-bar">
    <div class="elbow" data-opens-palette />
    <PaletteMenu v-model="palette" />
    <InterviewTitle
      :current="interviewId"
      :interviews="interviews"
      :open="interviewsOpen"
      @open="openInterviews"
      @close="closeInterviews"
      @choose="chooseInterview"
    />
    <div class="cap" data-opens-palette />
    <div class="bars" aria-hidden="true">
      <i data-opens-palette /><i data-opens-palette /><i data-opens-palette />
    </div>
  </div>
  <AppToolbar
    v-if="scriptState === 'ready' && !contextOpen"
    ref="toolbar"
    v-model:search-text="searchText"
    v-model:search-body="searchBody"
    :save-state="saveState"
    :interviewing="interviewing"
    :formats="formats"
    :link="link"
    :link-open="linkOpen"
    :link-targets="linkTargets"
    :can-edit-pieces="canEditPieces"
    :read-aloud-supported="readAloudSupported"
    :reading="reading"
    :has-voice="hasVoice"
    @format="scriptDocument?.toggleFormat($event)"
    @highlight-color="scriptDocument?.setHighlightColor($event)"
    @toggle-link="toggleLinkPicker"
    @link-to="chooseTarget"
    @close-link="closeLinkPicker"
    @delete-piece="askToDelete"
    @land="setInterviewing(false)"
    @toggle-reading="toggleReading"
    @open-context="showContext"
  />
  <div v-if="scriptState === 'empty' && !contextOpen" class="search">
    <ContextButton ref="emptyScriptContext" @open="showContext" />
  </div>
  <AppNotices
    v-model:rejection="rejection"
    v-model:notice="notice"
    v-model:piece-not-found="pieceNotFound"
    :save-state="saveState"
    @retry="saver?.retryNow()"
    @reload="reload"
  />
  <ContextNotices
    :names="unsavedContexts"
    :texts="contextTexts"
    @retry="retryContext"
    @reload="reload"
  />
  <div class="workspace">
    <aside class="side" :inert="contextOpen || undefined">
      <div class="label">// esquema</div>
      <ScriptOutline
        v-if="scriptState === 'ready' && script && results.length > 0"
        :pieces="results"
        :active-id="activeId"
        :reorderable="reorderable"
        @select="openPiece"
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
      <div class="rail" aria-hidden="true">
        <i :data-opens-palette="editing || undefined" />
        <i :data-opens-palette="editing || undefined" />
      </div>
    </aside>
    <main
      class="text"
      data-testid="script-scroll"
      :inert="contextOpen || undefined"
      @scroll="
        updateActivePiece($event);
        hideLinkMenu();
      "
    >
      <p
        v-if="serverStatus === 'down'"
        data-testid="server-status"
        class="status"
        role="status"
      >
        {{ serverMessages[serverStatus] }}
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
        @edited="onEdited"
        @rejected="rejection = $event"
        @merge-ask="askToMerge"
        @formats="showFormats"
        @link="setLinkState"
        @link-shortcut="openLinkPicker"
        @link-menu="openLinkMenu"
        @selection-moved="hideLinkMenu"
      />
    </main>
    <ContextView
      v-if="contextOpen"
      v-model:active="activeContext"
      :texts="contextTexts"
      @edit="editContext"
      @load="loadContext"
      @close="backToScript"
    />
  </div>
  <LinkMenu
    v-if="linkMenu"
    :title="linkMenu.title"
    :top="linkMenu.top"
    :left="linkMenu.left"
    @go="goToLinkedPiece"
    @change="changeLinkTarget"
    @remove="removeLink"
    @close="closeLinkMenu"
  />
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
  <AppBottomBar
    v-if="!interviewing"
    ref="bottomBar"
    :can-take-off="scriptState === 'ready'"
    @takeoff="setInterviewing(true)"
  >
    <AiStrip
      :status="aiStatus"
      :problem="aiProblem"
      @toggle="toggleAi"
      @retry="retryAi"
    />
  </AppBottomBar>
</template>
