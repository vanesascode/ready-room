const GAP = 10;
const SCREEN_MARGIN = 12;

export type MenuPlace = {
  "--menu-x": string;
  maxHeight: string;
  top?: string;
  bottom?: string;
};

export function menuPlace(
  x: number,
  y: number,
  screenHeight: number,
): MenuPlace {
  const below = screenHeight - y;
  const opensDown = below >= y;
  return {
    "--menu-x": `${x}px`,
    maxHeight: `${Math.max(y, below) - GAP - SCREEN_MARGIN}px`,
    ...(opensDown ? { top: `${y + GAP}px` } : { bottom: `${below + GAP}px` }),
  };
}
