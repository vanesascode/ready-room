import { expect, test } from "vitest";

import cases from "../../../shared/piece-heading-cases.json";
import { PIECE_HEADING } from "../pieces";

test.each(cases)(
  "piece headings agree with the shared cases: $heading",
  ({ heading, id }) => {
    expect(PIECE_HEADING.exec(heading)?.[1] ?? null).toBe(id);
  },
);
