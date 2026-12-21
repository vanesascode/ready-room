import { PREAMBLE_ID } from "../pieces/pieces";

export type DropPosition = "before" | "after";

export function dropPosition(
  clientY: number,
  top: number,
  height: number,
): DropPosition {
  return clientY < top + height / 2 ? "before" : "after";
}

export function dropBeforeId(
  ids: string[],
  targetId: string,
  position: DropPosition,
): string | null | undefined {
  const pieces = ids.filter((id) => id !== PREAMBLE_ID);
  if (targetId === PREAMBLE_ID) {
    return pieces[0] ?? null;
  }
  const index = pieces.indexOf(targetId);
  if (index === -1) {
    return undefined;
  }
  return position === "before" ? pieces[index] : (pieces[index + 1] ?? null);
}
