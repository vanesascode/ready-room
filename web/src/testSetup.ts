import { beforeEach } from "vitest";

// Tests that do not name an interview open "demo", as if it were the last one used.
beforeEach(() => localStorage.setItem("lastInterview", "demo"));

Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
Range.prototype.getBoundingClientRect = () => new DOMRect();
