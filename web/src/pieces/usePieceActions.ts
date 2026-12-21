import { computed, nextTick, ref, type Ref, type ShallowRef } from "vue";

import type { Saver, SaveState } from "../api/save";
import type ScriptDocument from "../editor/ScriptDocument.vue";

type PendingPiece = { id: string; title: string; links: number };

export function usePieceActions(options: {
  scriptDocument: Ref<InstanceType<typeof ScriptDocument> | null>;
  saver: ShallowRef<Saver | null>;
  saveState: Ref<SaveState>;
  editing: Ref<boolean>;
  searching: Ref<boolean>;
  activeId: Ref<string | null>;
  goToPiece: (id: string) => void;
}) {
  const { scriptDocument, saver, saveState, editing, searching, activeId } =
    options;
  const notice = ref<string | null>(null);
  const pendingDelete = ref<PendingPiece | null>(null);
  const pendingMerge = ref<PendingPiece | null>(null);

  const canEditPieces = computed(
    () =>
      editing.value &&
      saveState.value !== "conflict" &&
      saveState.value !== "error",
  );

  const reorderable = computed(() => canEditPieces.value && !searching.value);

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

  async function afterMove(id: string) {
    await saver.value?.saveNow();
    await nextTick();
    options.goToPiece(id);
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
    await saver.value?.saveNow();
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
    const current = saver.value;
    pendingDelete.value = null;
    if (!target || !current) {
      return;
    }
    await current.saveNow();
    if (current.hasUnsaved()) {
      notice.value =
        "No se ha borrado nada: antes hay que guardar el guion y no se ha podido. Tu texto sigue aquí.";
      return;
    }
    const openId = scriptDocument.value?.removePiece(target.id);
    if (!openId) {
      return;
    }
    await nextTick();
    options.goToPiece(openId);
    await current.saveNow(true);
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
    const current = saver.value;
    if (!target || !current) {
      return;
    }
    await current.saveNow();
    if (current.hasUnsaved()) {
      cancelMerge();
      notice.value =
        "No se ha quitado nada: antes hay que guardar el guion y no se ha podido. Tu texto sigue aquí.";
      return;
    }
    pendingMerge.value = null;
    scriptDocument.value?.confirmMerge(target.id);
    await current.saveNow(true);
  }

  return {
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
  };
}
