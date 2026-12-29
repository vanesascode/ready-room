import { SaveConflict } from "./save";

const SAVE_TIMEOUT_MS = 5000;

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code = "",
    readonly detail = "",
  ) {
    super(`HTTP ${status}`);
  }
}

async function httpError(response: Response): Promise<HttpError> {
  try {
    const { code, detail } = (await response.json()) as Record<string, unknown>;
    if (typeof code === "string" && typeof detail === "string") {
      return new HttpError(response.status, code, detail);
    }
  } catch {
    return new HttpError(response.status);
  }
  return new HttpError(response.status);
}

export async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw await httpError(response);
  }
  return (await response.json()) as T;
}

export async function postJson(url: string, body: unknown): Promise<void> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  });
  if (!response.ok) {
    throw await httpError(response);
  }
}

export async function putJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
  });
  if (response.status === 409) {
    throw new SaveConflict();
  }
  if (!response.ok) {
    throw await httpError(response);
  }
  return (await response.json()) as T;
}
