import { getJson } from "../api/http";

const LAST_INTERVIEW_KEY = "lastInterview";

export function requestedInterview(): string | null {
  return new URLSearchParams(window.location.search).get("entrevista") || null;
}

export function lastInterview(): string | null {
  return localStorage.getItem(LAST_INTERVIEW_KEY);
}

export function rememberInterview(id: string) {
  localStorage.setItem(LAST_INTERVIEW_KEY, id);
}

export async function fetchInterviews(): Promise<string[]> {
  return (await getJson<{ interviews: string[] }>("/api/entrevistas"))
    .interviews;
}
