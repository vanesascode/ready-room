#!/usr/bin/env node
import { readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_GAP_MINUTES = 20;

export function dayKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function activeHoursByDay(timestamps, gapMinutes = DEFAULT_GAP_MINUTES) {
  const sorted = [...timestamps].sort((a, b) => a - b);
  const maxGap = gapMinutes * 60 * 1000;
  const perDay = new Map();
  for (let i = 1; i < sorted.length; i += 1) {
    const gap = sorted[i] - sorted[i - 1];
    if (gap <= maxGap) {
      const key = dayKey(sorted[i - 1]);
      perDay.set(key, (perDay.get(key) ?? 0) + gap / 3600000);
    }
  }
  return perDay;
}

export function filterByRange(perDay, from, to) {
  return new Map(
    [...perDay].filter(([day]) => (!from || day >= from) && (!to || day <= to)),
  );
}

export function sessionTimestamps(jsonlText) {
  const stamps = [];
  for (const line of jsonlText.split("\n")) {
    try {
      const entry = JSON.parse(line);
      if (
        (entry.type === "user" || entry.type === "assistant") &&
        entry.timestamp
      ) {
        stamps.push(new Date(entry.timestamp));
      }
    } catch {
      continue;
    }
  }
  return stamps;
}

function parseArgs(argv) {
  const options = { gap: DEFAULT_GAP_MINUTES };
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i].replace(/^--/, "");
    options[name] = name === "gap" ? Number(argv[i + 1]) : argv[i + 1];
  }
  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const projects = join(homedir(), ".claude", "projects");
  const marker = options.only ?? "learning-2027";
  const stamps = readdirSync(projects)
    .filter((folder) => folder.includes(marker))
    .flatMap((folder) =>
      readdirSync(join(projects, folder))
        .filter((name) => name.endsWith(".jsonl"))
        .flatMap((name) =>
          sessionTimestamps(
            readFileSync(join(projects, folder, name), "utf-8"),
          ),
        ),
    );
  const perDay = filterByRange(
    activeHoursByDay(stamps, options.gap),
    options.from,
    options.to,
  );
  let total = 0;
  for (const day of [...perDay.keys()].sort()) {
    total += perDay.get(day);
    console.log(`${day}  ${perDay.get(day).toFixed(1)} h`);
  }
  console.log(
    `Total  ${total.toFixed(1)} h (pausa a partir de ${options.gap} min)`,
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
