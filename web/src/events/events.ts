import { HttpError, postJson } from "../api/http";
import type { SaveFailure } from "../api/save";
import type { ContextName } from "../context/contextTexts";

type AppEvent = { interview: string } & (
  | { event: "section_opened"; piece: string }
  | {
      event: "save_failed";
      text: "guion" | ContextName;
      reason: SaveFailure;
    }
);

export const RESEND_DELAY_MS = 5000;

const wasRejected = (error: unknown) =>
  error instanceof HttpError && error.status < 500;

export async function recordEvent(event: AppEvent): Promise<void> {
  try {
    await postJson("/api/eventos", event);
  } catch (error) {
    console.warn(`The event ${event.event} could not be recorded`);
    if (event.event === "save_failed" && !wasRejected(error)) {
      setTimeout(() => void recordEvent(event), RESEND_DELAY_MS);
    }
  }
}
