import { getJson, HttpError, putJson } from "../api/http";

export type AiStatus = {
  enabled: boolean;
  allowed_by_config: boolean;
  spent_eur: number;
  warning_eur: number;
  limit_eur: number;
  state: "normal" | "warning" | "blocked";
};

export async function fetchAiStatus(): Promise<AiStatus> {
  const status = await getJson<AiStatus>("/api/gasto");
  if (typeof status.spent_eur !== "number") {
    throw new Error("Unexpected answer");
  }
  return status;
}

export function saveAiEnabled(enabled: boolean): Promise<AiStatus> {
  return putJson<AiStatus>("/api/ia", { enabled });
}

const DAMAGED_FILES: Record<string, string> = {
  config_not_valid: "config.json",
  event_log: "eventos.jsonl",
};

export function problemMessage(error: unknown): string {
  const file = error instanceof HttpError && DAMAGED_FILES[error.code];
  return file
    ? `La IA está parada: hay un problema con ${file}. Corrígelo y pulsa «IA sin datos». Detalle: ${error.detail}.`
    : "No se puede leer el estado de la IA. Comprueba que el servidor está arrancado y pulsa «IA sin datos».";
}

export function euros(amount: number): string {
  return `${amount.toFixed(2).replace(".", ",")} €`;
}

export function spendNote(status: AiStatus): string {
  return {
    normal: "",
    warning: "cerca del límite",
    blocked: "límite alcanzado",
  }[status.state];
}
