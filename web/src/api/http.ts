import { SaveConflict } from "./save";

const SAVE_TIMEOUT_MS = 5000;

export class HttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

export async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new HttpError(response.status);
  }
  return (await response.json()) as T;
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
    throw new HttpError(response.status);
  }
  return (await response.json()) as T;
}
