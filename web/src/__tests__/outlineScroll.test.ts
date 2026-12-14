import { expect, test } from "vitest";

import { scrollTopToReveal } from "../outlineScroll";

test("an item above the view scrolls up to it", () => {
  expect(scrollTopToReveal(40, 20, 100, 200)).toBe(40);
});

test("an item below the view scrolls just enough to show its end", () => {
  expect(scrollTopToReveal(350, 30, 100, 200)).toBe(180);
});

test("an item already in view leaves the scroll where it is", () => {
  expect(scrollTopToReveal(150, 30, 100, 200)).toBe(100);
});
