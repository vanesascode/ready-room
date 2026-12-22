import { ref, type Ref } from "vue";

import type ScriptDocument from "../editor/ScriptDocument.vue";
import {
  NO_LINK,
  type LinkMenuInfo,
  type LinkState,
  type LinkTarget,
} from "./links";

export function useLinks(options: {
  scriptDocument: Ref<InstanceType<typeof ScriptDocument> | null>;
  notice: Ref<string | null>;
  followLink: (id: string) => void;
}) {
  const link = ref<LinkState>(NO_LINK);
  const linkMenu = ref<LinkMenuInfo | null>(null);
  const linkOpen = ref(false);
  const targets = ref<LinkTarget[]>([]);

  function openLinkPicker() {
    if (link.value.blocked) {
      options.notice.value = link.value.blocked;
      return;
    }
    targets.value = options.scriptDocument.value?.linkTargets() ?? [];
    linkOpen.value = true;
  }

  function toggleLinkPicker() {
    if (linkOpen.value) {
      linkOpen.value = false;
    } else {
      openLinkPicker();
    }
  }

  function chooseTarget(id: string) {
    linkOpen.value = false;
    options.scriptDocument.value?.linkTo(id);
  }

  function closeLinkPicker(backToText: boolean) {
    linkOpen.value = false;
    if (backToText) {
      options.scriptDocument.value?.focusText();
    }
  }

  function goToLinkedPiece() {
    const id = linkMenu.value?.id;
    linkMenu.value = null;
    if (id) {
      options.followLink(id);
    }
  }

  function changeLinkTarget() {
    linkMenu.value = null;
    options.scriptDocument.value?.selectLink();
    openLinkPicker();
  }

  function removeLink() {
    linkMenu.value = null;
    options.scriptDocument.value?.removeLink();
  }

  function closeLinkMenu(backToText: boolean) {
    linkMenu.value = null;
    if (backToText) {
      options.scriptDocument.value?.focusText();
    }
  }

  return {
    link,
    linkMenu,
    goToLinkedPiece,
    changeLinkTarget,
    removeLink,
    closeLinkMenu,
    linkOpen,
    targets,
    openLinkPicker,
    toggleLinkPicker,
    chooseTarget,
    closeLinkPicker,
  };
}
