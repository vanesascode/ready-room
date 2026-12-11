import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const WORD_RULES = [/^(guion|cv|oferta|terminos|sensitive)/];
const WORDS = new Set([
  "guion",
  "cv",
  "oferta",
  "offer",
  "resume",
  "curriculum",
  "terminos",
  "sensitive",
  "secret",
  "secrets",
  "credential",
  "credentials",
]);
const FILE_RULES = [
  /^config\.json$/,
  /^\.env$/,
  /^\.env\.(?!example$)/,
  /^id_(rsa|dsa|ecdsa|ed25519)$/,
  /\.(pem|key|p12|pfx)$/,
];

// Fictional examples may use those names (e.g. guion-ejemplo.md).
const EXCEPTION_PATHS = [
  /^spikes\/[^/]+\/fixtures\//,
  /^server\/tests\/fixtures\//,
  /^web\/tests\/fixtures\//,
];

// Built from two words so this file does not contain the marker itself.
export const MARKER = ["REVIEW", "CLAUDE"].join(" ");
// Prose in Markdown (README, docs) may talk about the marker; code never may.
const MARKER_ALLOWED_PATHS = [/\.md$/];

function normalize(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function looksPersonal(part, isFile) {
  const name = normalize(part);
  if (WORD_RULES.some((rule) => rule.test(name))) return true;
  if (name.split(/[^a-z0-9]+/).some((word) => WORDS.has(word))) return true;
  return isFile && FILE_RULES.some((rule) => rule.test(name));
}

export function findSensitiveFiles(paths) {
  return paths.filter((path) => {
    const posix = path.replaceAll("\\", "/");
    if (EXCEPTION_PATHS.some((rule) => rule.test(posix))) return false;
    const parts = posix.split("/");
    return parts.some((part, index) =>
      looksPersonal(part, index === parts.length - 1),
    );
  });
}

export function findMarkers(diff) {
  const found = [];
  let file = "";
  let line = 0;
  let inHunk = false;
  for (const text of diff.split("\n")) {
    if (text.startsWith("diff --git ")) {
      inHunk = false;
    } else if (!inHunk && text.startsWith("+++ ")) {
      file = text.slice(4).replace(/\t$/, "").replace(/^b\//, "");
    } else if (text.startsWith("@@")) {
      inHunk = true;
      line = Number(/\+(\d+)/.exec(text)?.[1] ?? 0) - 1;
    } else if (text.startsWith("+")) {
      line += 1;
      if (
        text.includes(MARKER) &&
        !MARKER_ALLOWED_PATHS.some((rule) => rule.test(file))
      ) {
        found.push({ file, line });
      }
    }
  }
  return found;
}

function git(args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

function main() {
  const staged = git([
    "-c",
    "core.quotepath=false",
    "diff",
    "--cached",
    "--name-only",
    "--diff-filter=ACMR",
    "-z",
  ])
    .split("\0")
    .filter(Boolean);
  const sensitive = findSensitiveFiles(staged);
  const markers = findMarkers(
    git([
      "-c",
      "core.quotepath=false",
      "diff",
      "--cached",
      "-U0",
      "--no-color",
      "--no-renames",
    ]),
  );

  if (sensitive.length === 0 && markers.length === 0) return 0;

  if (sensitive.length > 0) {
    console.error(
      "Commit rejected: these files look personal (script, CV, job offer, config or secrets):",
    );
    for (const path of sensitive) console.error(`  - ${path}`);
    console.error(
      "They live in the data folder (DATA_DIR), outside the repo. Unstage them: git restore --staged <file>",
    );
    console.error(
      "If it is a fictional example, put it under a fixtures/ folder (spikes/*/fixtures/, server/tests/fixtures/, web/tests/fixtures/).",
    );
  }
  if (markers.length > 0) {
    console.error(`Commit rejected: leftover ${MARKER} review comments:`);
    for (const { file, line } of markers) console.error(`  - ${file}:${line}`);
    console.error("Resolve each comment and delete it before committing.");
  }
  return 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
