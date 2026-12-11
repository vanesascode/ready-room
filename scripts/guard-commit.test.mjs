import assert from "node:assert/strict";
import { test } from "node:test";

import { MARKER, findMarkers, findSensitiveFiles } from "./guard-commit.mjs";

test("blocks personal files by name, in any folder", () => {
  const blocked = findSensitiveFiles([
    "config.json",
    "docs/Guion-final.md",
    "web/src/CV.md",
    "notes/oferta_acme.txt",
    "x/terminos-sensibles.txt",
    "server/.env",
    "server/.env.local",
    "docs/mi-guion.md",
    "x/my-cv.pdf",
    "x/job-offer.pdf",
    "x/Resume.pdf",
    "notes/guion/ideas.md",
    "x/secrets.json",
    "x/credentials.json",
    "home/id_rsa",
    "x/server.key",
    "x/cert.pem",
  ]);
  assert.equal(blocked.length, 17);
});

test("lets ordinary files and .env.example through", () => {
  assert.deepEqual(
    findSensitiveFiles([
      "server/.env.example",
      "web/src/App.vue",
      "web/package.json",
      "docs/ROADMAP.md",
    ]),
    [],
  );
});

test("allows fictional examples under fixtures/", () => {
  assert.deepEqual(
    findSensitiveFiles(["spikes/sp1-editor/fixtures/guion-ejemplo.md"]),
    [],
  );
  assert.deepEqual(
    findSensitiveFiles(["server/tests/fixtures/cv-ficticio.md"]),
    [],
  );
});

test("finds review markers in added lines with their line number", () => {
  const diff = [
    "diff --git a/web/src/a.ts b/web/src/a.ts",
    "+++ b/web/src/a.ts",
    "@@ -1,0 +10,2 @@",
    "+const a = 1;",
    `+// ${MARKER} 1 (HIGH): algo`,
  ].join("\n");
  assert.deepEqual(findMarkers(diff), [{ file: "web/src/a.ts", line: 11 }]);
});

test("ignores the marker in removed lines and in Markdown", () => {
  const diff = [
    "diff --git a/web/src/a.ts b/web/src/a.ts",
    "+++ b/web/src/a.ts",
    "@@ -3 +3,0 @@",
    `-// ${MARKER} 1: viejo`,
    "diff --git a/README.md b/README.md",
    "+++ b/README.md",
    "@@ -1,0 +1 @@",
    `+El hook bloquea ${MARKER}`,
  ].join("\n");
  assert.deepEqual(findMarkers(diff), []);
});

test("blocks the marker in code anywhere, including docs/ and the guard itself", () => {
  const diff = [
    "diff --git a/docs/prototype/app.ts b/docs/prototype/app.ts",
    "+++ b/docs/prototype/app.ts",
    "@@ -0,0 +1 @@",
    `+// ${MARKER} 2 (LOW): x`,
    "diff --git a/scripts/guard-commit.mjs b/scripts/guard-commit.mjs",
    "+++ b/scripts/guard-commit.mjs",
    "@@ -0,0 +1 @@",
    `+// ${MARKER} 3 (LOW): y`,
  ].join("\n");
  assert.deepEqual(findMarkers(diff), [
    { file: "docs/prototype/app.ts", line: 1 },
    { file: "scripts/guard-commit.mjs", line: 1 },
  ]);
});

test("reads paths with spaces and counts a line that starts with '++ '", () => {
  const diff = [
    "diff --git a/dir con espacios/a b.ts b/dir con espacios/a b.ts",
    "+++ b/dir con espacios/a b.ts\t",
    "@@ -0,0 +1 @@",
    `+${MARKER} x`,
    "diff --git a/c.ts b/c.ts",
    "+++ b/c.ts",
    "@@ -0,0 +1 @@",
    `++ ${MARKER} y`,
  ].join("\n");
  assert.deepEqual(findMarkers(diff), [
    { file: "dir con espacios/a b.ts", line: 1 },
    { file: "c.ts", line: 1 },
  ]);
});
