export const HIGHLIGHT_COLORS = [
  { name: "blue", label: "Azul" },
  { name: "pink", label: "Rosa" },
  { name: "lilac", label: "Lila" },
  { name: "amber", label: "Amarillo" },
  { name: "orange", label: "Naranja" },
] as const;

export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]["name"];

export const DEFAULT_HIGHLIGHT: HighlightColor = HIGHLIGHT_COLORS[0].name;

export function highlightColor(value: unknown): HighlightColor {
  return (
    HIGHLIGHT_COLORS.find((color) => color.name === value)?.name ??
    DEFAULT_HIGHLIGHT
  );
}

export function highlightVariable(color: HighlightColor): string {
  return `var(--highlight-${color})`;
}
