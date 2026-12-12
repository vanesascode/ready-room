import { readFileSync } from "node:fs";

import { expect, test } from "vitest";

const css = readFileSync("src/style.css", "utf8");

test("the outline is the reference point for the position of its pills", () => {
  expect(css.length).toBeGreaterThan(0);
  const outlineRule = /(?:^|\n)\.outline \{([^}]*)\}/.exec(css);
  expect(outlineRule).not.toBeNull();
  expect(outlineRule?.[1]).toMatch(/position:\s*relative/);
});
