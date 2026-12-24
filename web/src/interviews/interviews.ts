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
  const response = await fetch("/api/entrevistas");
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return ((await response.json()) as { interviews: string[] }).interviews;
}
