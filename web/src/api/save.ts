import type { Piece } from "./script";

export type SaveState = "idle" | "saving" | "saved" | "error" | "conflict";
export type SaveFailure = "error" | "conflict";
export type SaveReply = { revision: string; pieces: Piece[] };

export class SaveConflict extends Error {}

type SaverOptions<Reply extends { revision: string }> = {
  send: (
    markdown: string,
    revision: string,
    backup?: boolean,
  ) => Promise<Reply>;
  getMarkdown: () => string | null;
  revision: string;
  onState: (state: SaveState) => void;
  onSaved: (markdown: string, reply: Reply) => void;
  onFailed?: (reason: SaveFailure) => void;
};

export type Saver = {
  edited: () => void;
  retryNow: () => void;
  saveNow: (backup?: boolean) => Promise<void>;
  hasUnsaved: () => boolean;
  hasConflict: () => boolean;
  dispose: () => void;
};

export const SAVE_DELAY_MS = 1000;
export const RETRY_DELAYS_MS = [1000, 2000, 4000, 5000];

export function createSaver<Reply extends { revision: string } = SaveReply>(
  options: SaverOptions<Reply>,
): Saver {
  let revision = options.revision;
  let edits = 0;
  let savedEdits = 0;
  let saving = false;
  let stopped = false;
  let conflict = false;
  let failures = 0;
  let forceBackup = false;
  let current: Promise<void> = Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | undefined;

  function schedule(delay: number) {
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), delay);
  }

  function flush(): Promise<void> {
    if (saving) {
      return current;
    }
    current = run();
    return current;
  }

  async function run() {
    clearTimeout(timer);
    if (saving || stopped) {
      return;
    }
    const markdown = options.getMarkdown();
    if (markdown === null) {
      return;
    }
    saving = true;
    const sentEdits = edits;
    const backup = forceBackup;
    options.onState("saving");
    let reply: Reply;
    try {
      reply = await (backup
        ? options.send(markdown, revision, true)
        : options.send(markdown, revision));
    } catch (error) {
      saving = false;
      if (stopped) {
        return;
      }
      if (error instanceof SaveConflict) {
        conflict = true;
        stopped = true;
        options.onState("conflict");
        options.onFailed?.("conflict");
        return;
      }
      options.onState("error");
      if (failures === 0) {
        options.onFailed?.("error");
      }
      schedule(RETRY_DELAYS_MS[Math.min(failures, RETRY_DELAYS_MS.length - 1)]);
      failures += 1;
      return;
    }
    saving = false;
    if (stopped) {
      return;
    }
    failures = 0;
    forceBackup = forceBackup && !backup;
    revision = reply.revision;
    savedEdits = sentEdits;
    options.onSaved(markdown, reply);
    if (edits === savedEdits) {
      options.onState("saved");
    } else {
      options.onState("saving");
      schedule(SAVE_DELAY_MS);
    }
  }

  return {
    edited() {
      edits += 1;
      if (stopped || saving) {
        return;
      }
      options.onState("saving");
      schedule(SAVE_DELAY_MS);
    },
    retryNow() {
      void flush();
    },
    async saveNow(backup = false) {
      forceBackup = forceBackup || backup;
      await current;
      await flush();
    },
    hasUnsaved: () => edits !== savedEdits,
    hasConflict: () => conflict,
    dispose() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
