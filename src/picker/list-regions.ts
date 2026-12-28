import type { PointerRegion } from "./pointer.ts";
import type { ScopeTabPlace } from "./scope-tabs.ts";

export const BODY_TOP = 4;
export const CONTENT_LEFT = 2;

export function listRegionsOf(
  owners: readonly number[],
  width: number,
  height: number,
  tabs: readonly ScopeTabPlace[],
  tabsRow: number,
): PointerRegion[] {
  return [
    { top: BODY_TOP, left: CONTENT_LEFT, width, height, target: { on: "list" } },
    ...owners.map((index, row) => ({
      top: BODY_TOP + row,
      left: CONTENT_LEFT,
      width,
      height: 1,
      target: { on: "row" as const, index },
    })),
    ...tabs.map(({ scope, left, width }) => ({
      top: tabsRow,
      left: CONTENT_LEFT + left,
      width,
      height: 1,
      target: { on: "tab" as const, scope },
    })),
  ];
}
