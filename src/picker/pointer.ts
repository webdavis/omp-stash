import type { Scope } from "../draft/scope.ts";

export type PointerTarget =
  { on: "row"; index: number } | { on: "tab"; scope: Scope } | { on: "list" } | { on: "preview" };
export type PointerButton =
  "left" | "middle" | "right" | "wheel-up" | "wheel-down" | "wheel-left" | "wheel-right" | "none";
export type PointerRegion = { top: number; left: number; width: number; height: number; target: PointerTarget };

export function targetAt(regions: readonly PointerRegion[], row: number, col: number): PointerTarget | undefined {
  return regions.findLast(
    ({ top, left, width, height }) => row >= top && row < top + height && col >= left && col < left + width,
  )?.target;
}
