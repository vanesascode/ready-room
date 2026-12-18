import assert from "node:assert/strict";
import { test } from "node:test";

import {
  activeHoursByDay,
  filterByRange,
  sessionTimestamps,
} from "./hours.mjs";

const at = (iso) => new Date(iso);

test("adds the gaps shorter than the pause and ignores the longer ones", () => {
  const perDay = activeHoursByDay(
    [
      at("2026-12-10T10:00:00"),
      at("2026-12-10T10:10:00"),
      at("2026-12-10T11:00:00"),
      at("2026-12-10T11:30:00"),
    ],
    20,
  );
  assert.equal(Math.round(perDay.get("2026-12-10") * 60), 10);
});

test("the pause length can be changed", () => {
  const stamps = [at("2026-12-10T10:00:00"), at("2026-12-10T10:50:00")];
  assert.equal(activeHoursByDay(stamps, 20).size, 0);
  assert.equal(
    Math.round(activeHoursByDay(stamps, 60).get("2026-12-10") * 60),
    50,
  );
});

test("timestamps are sorted before adding, so several sessions are merged", () => {
  const perDay = activeHoursByDay(
    [
      at("2026-12-10T10:10:00"),
      at("2026-12-10T10:00:00"),
      at("2026-12-10T10:05:00"),
    ],
    20,
  );
  assert.equal(Math.round(perDay.get("2026-12-10") * 60), 10);
});

test("a date range keeps only the days inside it", () => {
  const perDay = new Map([
    ["2026-12-09", 1],
    ["2026-12-10", 2],
    ["2026-12-11", 3],
  ]);
  assert.deepEqual(
    [...filterByRange(perDay, "2026-12-10", "2026-12-10")],
    [["2026-12-10", 2]],
  );
  assert.equal(filterByRange(perDay, undefined, undefined).size, 3);
});

test("only user and assistant lines with a timestamp are read, and bad lines are skipped", () => {
  const text = [
    JSON.stringify({ type: "user", timestamp: "2026-12-10T10:00:00Z" }),
    JSON.stringify({ type: "summary" }),
    "not json",
    JSON.stringify({ type: "assistant", timestamp: "2026-12-10T10:01:00Z" }),
  ].join("\n");
  assert.equal(sessionTimestamps(text).length, 2);
});
