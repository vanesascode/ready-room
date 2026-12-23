import { ref, watch, type Ref } from "vue";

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
  editing: Ref<boolean>;
  followLink: (id: string) => void;
}) {
  const link = ref<LinkState>(NO_LINK);
  const linkMenu = ref<LinkMenuInfo | null>(null);
  const linkOpen = ref(false);
  const targets = ref<LinkTarget[]>([]);

  watch(options.editing, (editing) => {
    if (!editing) {
      linkMenu.value = null;
      linkOpen.value = false;
    }
  });

  function setLinkState(state: LinkState) {
    link.value = state;
  }

  function backToText(wanted: boolean) {
    if (wanted) {
      options.scriptDocument.value?.focusText();
    }
  }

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

  function closeLinkPicker(toText: boolean) {
    linkOpen.value = false;
    backToText(toText);
  }

  function openLinkMenu(info: LinkMenuInfo) {
    linkMenu.value = info;
  }

  function hideLinkMenu() {
    linkMenu.value = null;
  }

  function closeLinkMenu(toText: boolean) {
    hideLinkMenu();
    backToText(toText);
  }

  function goToLinkedPiece() {
    const id = linkMenu.value?.id;
    hideLinkMenu();
    if (id) {
      options.followLink(id);
    }
  }

  function changeLinkTarget() {
    hideLinkMenu();
    const state = options.scriptDocument.value?.selectLink();
    if (state) {
      link.value = state;
    }
    openLinkPicker();
  }

  function removeLink() {
    hideLinkMenu();
    options.scriptDocument.value?.removeLink();
  }

  return {
    link,
    setLinkState,
    linkOpen,
    targets,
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
  };
}
