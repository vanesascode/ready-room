import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import serverAddress from "../server-address.json" with { type: "json" };

const root = fileURLToPath(new URL("..", import.meta.url));
const healthUrl = `http://${serverAddress.apiHost}:${serverAddress.apiPort}/api/health`;

let stopping = false;
let interrupted = false;
let failureCode = 0;

const processes = [];

function start({ name, command, args, cwd }) {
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
  processes.push(child);
}

async function serverIsUp() {
  try {
    const response = await fetch(healthUrl, {
      signal: AbortSignal.timeout(1000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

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

start({
  name: "server",
  command: "uv",
  args: ["run", "server"],
  cwd: `${root}server`,
});

while (!stopping && !(await serverIsUp())) await sleep(200);

if (!stopping) {
  start({
    name: "web",
    command: process.execPath,
    args: ["node_modules/vite/bin/vite.js"],
    cwd: `${root}web`,
  });
}
