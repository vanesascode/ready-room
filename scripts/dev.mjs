import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

let stopping = false;
let interrupted = false;
let failureCode = 0;

const processes = [
  {
    name: "server",
    command: "uv",
    args: ["run", "server"],
    cwd: `${root}server`,
  },
  {
    name: "web",
    command: process.execPath,
    args: ["node_modules/vite/bin/vite.js"],
    cwd: `${root}web`,
  },
].map(({ name, command, args, cwd }) => {
  const child = spawn(command, args, { cwd, stdio: "inherit" });
  child.on("error", (error) => {
    if (stopping) return;
    failureCode = 1;
    console.error(
      `[dev] cannot start ${name} (${command}): ${error.message}. Is it installed and on your PATH?`,
    );
    stopAll();
  });
  child.on("exit", (code) => {
    if (stopping) return;
    failureCode = code || 1;
    console.error(`[dev] ${name} stopped (code ${code}); stopping the rest.`);
    stopAll();
  });
  return child;
});

function stopAll() {
  if (stopping) return;
  stopping = true;
  for (const child of processes) {
    if (child.pid === undefined) continue;
    if (process.platform === "win32") {
      spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else {
      child.kill("SIGTERM");
    }
  }
  // Ctrl+C reaches the children too, so decide "clean stop" only after the dust settles.
  setTimeout(() => process.exit(interrupted ? 0 : failureCode), 500);
}

function onSignal() {
  interrupted = true;
  stopAll();
}

process.on("SIGINT", onSignal);
process.on("SIGTERM", onSignal);
