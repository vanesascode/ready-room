// The pre-commit hook and the CI call this same script, so they never disagree.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

const checks = [
  { name: "server: ruff (lint)", cwd: "server", cmd: "uv run ruff check ." },
  {
    name: "server: ruff (format)",
    cwd: "server",
    cmd: "uv run ruff format --check .",
  },
  { name: "server: pyright (types)", cwd: "server", cmd: "uv run pyright" },
  { name: "server: pytest", cwd: "server", cmd: "uv run pytest -q" },
  {
    name: "scripts: node tests",
    cwd: ".",
    cmd: "node --test scripts/*.test.mjs",
  },
  { name: "web: ESLint", cwd: "web", cmd: "npm run lint" },
  { name: "web: Prettier", cwd: "web", cmd: "npm run format:check" },
  { name: "web: types and build", cwd: "web", cmd: "npm run build" },
  { name: "web: Vitest", cwd: "web", cmd: "npm test" },
];

const failed = [];
for (const { name, cwd, cmd } of checks) {
  console.log(`\n=== ${name} ===`);
  const result = spawnSync(cmd, {
    cwd: `${root}${cwd}`,
    stdio: "inherit",
    shell: true,
  });
  if (result.status !== 0) failed.push(name);
}

console.log("\n=== Summary ===");
if (failed.length === 0) {
  console.log(`All ${checks.length} checks passed.`);
} else {
  console.error(`${failed.length} of ${checks.length} checks failed:`);
  for (const name of failed) console.error(`  - ${name}`);
  process.exit(1);
}
