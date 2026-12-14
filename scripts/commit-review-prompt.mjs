#!/usr/bin/env node
// Claude Code PreToolUse hook: before a `git commit` that includes code changes, ask the person
// whether the critical review and the second opinion have been done (build-implementation, step 5a).
//
//   1. Code changed and no finished `*-revision-critica.md` among the changes -> ask about the critical review.
//   2. Critical review finished but no `*-revision-codigo.md`            -> ask about the second opinion.
//   3. Both there (or no code changes)                                 -> say nothing.
//
// It asks (permissionDecision "ask"); the person decides. The prompts are in Spanish on purpose:
// they are read by the person, not by the program. Copy this file to the project's scripts/ folder and
// adjust CODE_PATTERNS (see plan-backlog/references/repo-and-board.md).
//
// How it is wired, in .claude/settings.json (PreToolUse, matcher "Bash|PowerShell"):
//   { "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/scripts/commit-review-prompt.mjs"] }
// Why this form (the "exec form"): Claude Code starts node directly, with no shell in between.
// The shell form `node "$CLAUDE_PROJECT_DIR/..."` depends on the shell: on Windows hooks run in Git Bash,
// or in PowerShell when Git Bash is missing, and PowerShell does not expand `$CLAUDE_PROJECT_DIR`
// (it would need `$env:`), so the path became "/scripts/..." and the hook failed on every shell call.
// `${CLAUDE_PROJECT_DIR}` is replaced by Claude Code itself before anything runs, so it behaves the same
// in every shell. In exec form `command` must be a real executable: node.exe is, .cmd and .bat shims are not.
// The hook reads the tool call as JSON on stdin, never blocks by itself, and does nothing if the input is unusable.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const CODE_PATTERNS = [/^server\/src\//, /^web\/src\//, /^scripts\//];
export const BIG_DIFF_LINES = 200;
const CRITICAL_SUFFIX = "-revision-critica.md";
const REVIEW_SUFFIX = "-revision-codigo.md";
const REQUIRED_SECTIONS = [1, 7];

export function isGitCommit(command) {
  return /\bgit\s+(?:-[Cc]\s+\S+\s+)*commit\b/.test(command ?? "");
}

// What is wrong with a critical review (empty list = finished). It checks the review is complete,
// not that its evidence is good.
export function criticalReviewProblems(text) {
  const problems = [];
  const prose = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  // A placeholder is <text> that does not follow a word character, so Promise<string> is fine.
  const placeholders = prose.match(/(?<![\w>])<[^<>\n]+>/g) ?? [];
  if (placeholders.length > 0) {
    problems.push(`aún tiene ${placeholders.length} hueco(s) de la plantilla, por ejemplo ${placeholders[0]}`);
  }
  for (const number of REQUIRED_SECTIONS) {
    if (!new RegExp(`^## ${number}\\. `, "m").test(text)) problems.push(`falta la sección ${number}`);
  }
  if (!/^Segunda opinión/m.test(text)) problems.push("falta la línea de la segunda opinión");
  return problems;
}

// The question to ask, or null when there is nothing to ask. `criticalProblems` maps each changed
// critical review to its problems.
export function commitQuestion({ changed, lines, criticalProblems }) {
  if (!changed.some((file) => CODE_PATTERNS.some((pattern) => pattern.test(file)))) return null;

  const criticalFiles = changed.filter((file) => file.endsWith(CRITICAL_SUFFIX));
  if (criticalFiles.length === 0) {
    return [
      "Este commit cambia código y no hay revisión crítica de la historia (un `*-revision-critica.md` en `docs/.../review/`).",
      "¿Quieres hacerla antes del commit? Responde NO para cancelar el commit y hacerla; responde SÍ si este cambio no la necesita.",
    ].join("\n");
  }
  const unfinished = criticalFiles.filter((file) => (criticalProblems[file] ?? []).length > 0);
  if (unfinished.length > 0) {
    const detail = unfinished.map((file) => `${file}: ${criticalProblems[file].join("; ")}`).join("\n");
    return [
      "La revisión crítica existe pero no está terminada:",
      detail,
      "Responde NO para cancelar el commit y terminarla; responde SÍ para seguir tal cual.",
    ].join("\n");
  }
  if (!changed.some((file) => file.endsWith(REVIEW_SUFFIX))) {
    const mandatory =
      lines > BIG_DIFF_LINES
        ? ` El cambio tiene unas ${lines} líneas (más de ${BIG_DIFF_LINES}): la segunda opinión es obligatoria.`
        : " Es obligatoria si la historia toca seguridad, datos, llamadas externas o IA, o pasa de unas 200 líneas.";
    return [
      "La revisión crítica está hecha. Falta la segunda opinión con otro agente (skill `review-code`)." + mandatory,
      "¿La hacemos ahora? Responde NO para cancelar el commit y hacerla; responde SÍ para seguir sin ella.",
    ].join("\n");
  }
  return null;
}

function git(cwd, args) {
  const result = spawnSync("git", ["-c", "core.quotepath=false", ...args], { cwd, encoding: "utf8" });
  return result.status === 0 ? result.stdout : "";
}

// Files and size of the whole change: working tree against main, plus untracked files.
export function gatherChange(cwd) {
  const base = git(cwd, ["rev-parse", "--verify", "-q", "origin/main"]) ? "origin/main" : "HEAD";
  const tracked = git(cwd, ["diff", "--name-only", base]).split("\n");
  const untracked = git(cwd, ["ls-files", "--others", "--exclude-standard"]).split("\n");
  const changed = [...new Set([...tracked, ...untracked].filter(Boolean))];
  let lines = 0;
  for (const row of git(cwd, ["diff", "--numstat", base]).split("\n")) {
    const [added, removed] = row.split("\t");
    lines += (Number(added) || 0) + (Number(removed) || 0);
  }
  const criticalProblems = {};
  for (const file of changed.filter((name) => name.endsWith(CRITICAL_SUFFIX))) {
    const path = join(cwd, file);
    criticalProblems[file] = existsSync(path)
      ? criticalReviewProblems(readFileSync(path, "utf8"))
      : ["el fichero ya no existe"];
  }
  return { changed, lines, criticalProblems };
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return 0; // no usable input: do not interfere
  }
  if (!isGitCommit(input?.tool_input?.command)) return 0;
  const question = commitQuestion(gatherChange(input.cwd ?? process.cwd()));
  if (question) {
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "ask",
          permissionDecisionReason: question,
        },
      }),
    );
  }
  return 0;
}

if (resolve(process.argv[1] ?? "") === resolve(fileURLToPath(import.meta.url))) {
  process.exit(main());
}
