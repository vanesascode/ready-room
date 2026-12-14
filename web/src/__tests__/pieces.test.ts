import { expect, test } from "vitest";

import cases from "../../../shared/piece-heading-cases.json";
import { PIECE_HEADING, pieceIdFromHref } from "../pieces";

test.each(cases)(
  "piece headings agree with the shared cases: $heading",
  ({ heading, id }) => {
    expect(PIECE_HEADING.exec(heading)?.[1] ?? null).toBe(id);
  },
);

test.each([
  ["#7", "7"],
  ["#abc", "abc"],
  ["#", null],
  ["https://example.com/#7", null],
  ["", null],
  [null, null],
])("a link target %s points to piece %s", (href, id) => {
  expect(pieceIdFromHref(href)).toBe(id);
});
