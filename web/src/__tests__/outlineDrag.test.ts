import { expect, test } from "vitest";

import { dropBeforeId, dropPosition } from "../outlineDrag";

test("the upper half of an item means before it and the lower half after it", () => {
  expect(dropPosition(100, 100, 20)).toBe("before");
  expect(dropPosition(109, 100, 20)).toBe("before");
  expect(dropPosition(110, 100, 20)).toBe("after");
  expect(dropPosition(119, 100, 20)).toBe("after");
});

test("dropping before an item puts the piece before it; after it, before the next one", () => {
  const ids = ["1", "2", "3"];
  expect(dropBeforeId(ids, "2", "before")).toBe("2");
  expect(dropBeforeId(ids, "2", "after")).toBe("3");
});

test("dropping after the last item puts the piece at the end", () => {
  expect(dropBeforeId(["1", "2", "3"], "3", "after")).toBeNull();
});

test("«Introducción» is not a piece: dropping on it puts the piece first", () => {
  const ids = ["inicio", "1", "2"];
  expect(dropBeforeId(ids, "inicio", "before")).toBe("1");
  expect(dropBeforeId(ids, "inicio", "after")).toBe("1");
  expect(dropBeforeId(ids, "1", "before")).toBe("1");
});

test("an unknown target gives no position", () => {
  expect(dropBeforeId(["1", "2"], "9", "before")).toBeUndefined();
});
