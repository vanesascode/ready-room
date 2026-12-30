const PALETTE_KEY = "palette";

export const PALETTES = [
  { id: "classic", label: "Classic", year: 1987 },
  { id: "holodeck", label: "Holodeck", year: 1987 },
  { id: "voyager", label: "Voyager", year: 1995 },
  { id: "nemesis-blue", label: "Nemesis Blue", year: 2002 },
  { id: "picard", label: "Picard", year: 2020 },
  { id: "lower-decks", label: "Lower Decks", year: 2020 },
  { id: "lower-decks-padd", label: "Lower Decks PADD", year: 2020 },
] as const;

export type PaletteId = (typeof PALETTES)[number]["id"];

const DEFAULT_PALETTE: PaletteId = "holodeck";

export function savedPalette(): PaletteId {
  const saved = localStorage.getItem(PALETTE_KEY);
  return PALETTES.find(({ id }) => id === saved)?.id ?? DEFAULT_PALETTE;
}

export function savePalette(id: PaletteId) {
  localStorage.setItem(PALETTE_KEY, id);
}
