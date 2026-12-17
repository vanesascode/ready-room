import { SaveConflict, type SaveReply } from "./save";

export type Piece = { id: string; title: string };
export type Script = { markdown: string; pieces: Piece[]; revision: string };

export class ScriptNotFound extends Error {}

export async function fetchScript(interviewId: string): Promise<Script> {
  const response = await fetch(
    `/api/entrevistas/${encodeURIComponent(interviewId)}/guion`,
  );
  if (response.status === 404) {
    throw new ScriptNotFound(interviewId);
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return (await response.json()) as Script;
}

const SAVE_TIMEOUT_MS = 5000;

export async function saveScript(
  interviewId: string,
  markdown: string,
  revision: string,
  backup = false,
): Promise<SaveReply> {
  const response = await fetch(
    `/api/entrevistas/${encodeURIComponent(interviewId)}/guion`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        backup ? { revision, markdown, backup } : { revision, markdown },
      ),
      signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
    },
  );
  if (response.status === 409) {
    throw new SaveConflict();
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return (await response.json()) as SaveReply;
}
