export type Piece = { id: string; title: string };
export type Script = { markdown: string; pieces: Piece[] };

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
