import { getJson, putJson } from "../api/http";

export const CONTEXT_NAMES = ["contexto", "cv", "oferta"] as const;

export type ContextName = (typeof CONTEXT_NAMES)[number];

export const CONTEXT_LABELS: Record<ContextName, string> = {
  contexto: "Contexto",
  cv: "CV",
  oferta: "Oferta",
};

const urlOf = (interviewId: string, name: ContextName) =>
  `/api/entrevistas/${encodeURIComponent(interviewId)}/${name}`;

export const fetchContext = (interviewId: string, name: ContextName) =>
  getJson<{ text: string; revision: string }>(urlOf(interviewId, name));

export const saveContext = (
  interviewId: string,
  name: ContextName,
  text: string,
  revision: string,
) =>
  putJson<{ revision: string }>(urlOf(interviewId, name), { revision, text });
