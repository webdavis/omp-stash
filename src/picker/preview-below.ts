const MOST_ROWS = 6;
const FEWEST_ROWS = 4;
const TABS_AND_DIVIDER_ROWS = 2;

export function previewBelowHeightOf(bodyMax: number, listed: number): number {
  const height = Math.min(MOST_ROWS, bodyMax - listed - TABS_AND_DIVIDER_ROWS);
  return height < FEWEST_ROWS ? 0 : height;
}
