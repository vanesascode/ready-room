import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  createSaver,
  RETRY_DELAYS_MS,
  SAVE_DELAY_MS,
  SaveConflict,
  type SaveReply,
  type SaveState,
} from "../save";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup(
  send: (markdown: string, revision: string) => Promise<SaveReply>,
) {
  const states: SaveState[] = [];
  const saved: string[] = [];
  let text = "v1";
  const saver = createSaver({
    send,
    getMarkdown: () => text,
    revision: "r0",
    onState: (state) => states.push(state),
    onSaved: (markdown) => saved.push(markdown),
  });
  return {
    saver,
    states,
    saved,
    type: (next: string) => {
      text = next;
      saver.edited();
    },
  };
}

const ok = (revision: string): SaveReply => ({ revision, pieces: [] });

test("it saves one second after the last keystroke", async () => {
  const send = vi.fn().mockResolvedValue(ok("r1"));
  const { type, states, saved } = setup(send);
  type("hola");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS - 1);
  expect(send).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(send).toHaveBeenCalledWith("hola", "r0");
  expect(states.at(-1)).toBe("saved");
  expect(saved).toEqual(["hola"]);
});

test("each keystroke restarts the wait and only one save is sent", async () => {
  const send = vi.fn().mockResolvedValue(ok("r1"));
  const { type } = setup(send);
  type("a");
  await vi.advanceTimersByTimeAsync(600);
  type("ab");
  await vi.advanceTimersByTimeAsync(999);
  expect(send).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith("ab", "r0");
});

test("the next save carries the revision the server gave back", async () => {
  const send = vi
    .fn()
    .mockResolvedValueOnce(ok("r1"))
    .mockResolvedValueOnce(ok("r2"));
  const { type } = setup(send);
  type("a");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  type("ab");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  expect(send).toHaveBeenNthCalledWith(2, "ab", "r1");
});

test("what is typed while a save is in flight is saved afterwards", async () => {
  let finish: (reply: SaveReply) => void = () => undefined;
  const send = vi
    .fn()
    .mockImplementationOnce(() => new Promise<SaveReply>((r) => (finish = r)))
    .mockResolvedValueOnce(ok("r2"));
  const { type, saver, states } = setup(send);
  type("a");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  type("ab");
  finish(ok("r1"));
  await vi.advanceTimersByTimeAsync(0);
  expect(saver.hasUnsaved()).toBe(true);
  expect(states.at(-1)).toBe("saving");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  expect(send).toHaveBeenNthCalledWith(2, "ab", "r1");
  expect(saver.hasUnsaved()).toBe(false);
  expect(states.at(-1)).toBe("saved");
});

test("a failed save is retried with growing waits until it works", async () => {
  const send = vi.fn().mockRejectedValue(new Error("down"));
  const { type, states, saver } = setup(send);
  type("a");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  expect(states.at(-1)).toBe("error");
  expect(saver.hasUnsaved()).toBe(true);
  for (const [index, delay] of RETRY_DELAYS_MS.entries()) {
    await vi.advanceTimersByTimeAsync(delay - 1);
    expect(send).toHaveBeenCalledTimes(index + 1);
    await vi.advanceTimersByTimeAsync(1);
    expect(send).toHaveBeenCalledTimes(index + 2);
  }
  await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS.at(-1)!);
  expect(send).toHaveBeenCalledTimes(RETRY_DELAYS_MS.length + 2);
  send.mockResolvedValue(ok("r1"));
  await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS.at(-1)!);
  expect(states.at(-1)).toBe("saved");
  expect(saver.hasUnsaved()).toBe(false);
  const calls = send.mock.calls.length;
  await vi.advanceTimersByTimeAsync(60_000);
  expect(send).toHaveBeenCalledTimes(calls);
});

test("retry now does not wait", async () => {
  const send = vi
    .fn()
    .mockRejectedValueOnce(new Error("down"))
    .mockResolvedValueOnce(ok("r1"));
  const { type, saver, states } = setup(send);
  type("a");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  saver.retryNow();
  await vi.advanceTimersByTimeAsync(0);
  expect(send).toHaveBeenCalledTimes(2);
  expect(states.at(-1)).toBe("saved");
});

test("an old revision stops everything and nothing is sent again", async () => {
  const send = vi.fn().mockRejectedValue(new SaveConflict());
  const { type, states, saver } = setup(send);
  type("a");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  expect(states.at(-1)).toBe("conflict");
  type("ab");
  saver.retryNow();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(send).toHaveBeenCalledTimes(1);
  expect(saver.hasUnsaved()).toBe(true);
});

test("nothing is sent after it is disposed", async () => {
  const send = vi.fn().mockResolvedValue(ok("r1"));
  const { type, saver } = setup(send);
  type("a");
  saver.dispose();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(send).not.toHaveBeenCalled();
});

test("a retry after a failure sends the same text and the same revision", async () => {
  const sends: [string, string][] = [];
  const { type } = setup((markdown, revision) => {
    sends.push([markdown, revision]);
    return sends.length === 1
      ? Promise.reject(new Error("timeout"))
      : Promise.resolve(ok("r1"));
  });
  type("importante");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0]);
  expect(sends).toEqual([
    ["importante", "r0"],
    ["importante", "r0"],
  ]);
});

test("nothing is sent when the editor is gone", async () => {
  const send = vi.fn();
  const saver = createSaver({
    send,
    getMarkdown: () => null,
    revision: "r0",
    onState: () => undefined,
    onSaved: () => undefined,
  });
  saver.edited();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(send).not.toHaveBeenCalled();
  expect(saver.hasUnsaved()).toBe(true);
});

test("a save that finishes after dispose changes nothing", async () => {
  let finish: (reply: SaveReply) => void = () => undefined;
  const { saver, type, states, saved } = setup(
    () => new Promise<SaveReply>((resolve) => (finish = resolve)),
  );
  type("v2");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  saver.dispose();
  const before = [...states];
  finish(ok("r1"));
  await vi.advanceTimersByTimeAsync(10_000);
  expect(saved).toEqual([]);
  expect(states).toEqual(before);
});

test("saveNow saves at once and asks for the backup only when told to", async () => {
  const send = vi.fn().mockResolvedValue({ revision: "r1", pieces: [] });
  const saver = createSaver({
    send,
    getMarkdown: () => "texto",
    revision: "r0",
    onState: () => undefined,
    onSaved: () => undefined,
  });
  await saver.saveNow();
  expect(send).toHaveBeenLastCalledWith("texto", "r0");
  await saver.saveNow(true);
  expect(send).toHaveBeenLastCalledWith("texto", "r1", true);
  await saver.saveNow();
  expect(send).toHaveBeenLastCalledWith("texto", "r1");
  saver.dispose();
});

test("a backup that could not be sent is asked for again on the retry", async () => {
  const send = vi
    .fn()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue({ revision: "r1", pieces: [] });
  const saver = createSaver({
    send,
    getMarkdown: () => "texto",
    revision: "r0",
    onState: () => undefined,
    onSaved: () => undefined,
  });
  await saver.saveNow(true);
  await saver.saveNow();
  expect(send).toHaveBeenNthCalledWith(1, "texto", "r0", true);
  expect(send).toHaveBeenNthCalledWith(2, "texto", "r0", true);
  saver.dispose();
});

test("saveNow waits for a save already in flight before saving again", async () => {
  let release: (reply: { revision: string; pieces: [] }) => void = () =>
    undefined;
  const send = vi
    .fn()
    .mockImplementationOnce(() => new Promise((resolve) => (release = resolve)))
    .mockResolvedValue({ revision: "r2", pieces: [] });
  const saver = createSaver({
    send,
    getMarkdown: () => "texto",
    revision: "r0",
    onState: () => undefined,
    onSaved: () => undefined,
  });
  saver.retryNow();
  const waiting = saver.saveNow(true);
  await Promise.resolve();
  expect(send).toHaveBeenCalledTimes(1);
  release({ revision: "r1", pieces: [] });
  await waiting;
  expect(send).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenLastCalledWith("texto", "r1", true);
  saver.dispose();
});
