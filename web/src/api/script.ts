import { getJson, HttpError, putJson } from "./http";
import type { SaveReply } from "./save";

export type Piece = { id: string; title: string };
export type Script = { markdown: string; pieces: Piece[]; revision: string };

export class ScriptNotFound extends Error {}

const urlOf = (interviewId: string) =>
  `/api/entrevistas/${encodeURIComponent(interviewId)}/guion`;

export async function fetchScript(interviewId: string): Promise<Script> {
  try {
    return await getJson<Script>(urlOf(interviewId));
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      throw new ScriptNotFound(interviewId);
    }
    throw error;
  }
}

export function saveScript(
  interviewId: string,
  markdown: string,
  revision: string,
  backup = false,
): Promise<SaveReply> {
  return putJson(
    urlOf(interviewId),
    backup ? { revision, markdown, backup } : { revision, markdown },
  );
}
