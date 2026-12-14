import { expect, test } from "bun:test";
import { targetAt, type PointerRegion } from "../../../src/picker/pointer.ts";

const REGIONS: PointerRegion[] = [
  { top: 4, left: 2, width: 20, height: 3, target: { on: "list" } },
  { top: 5, left: 2, width: 20, height: 1, target: { on: "row", index: 1 } },
];

test("a cell belongs to the last region that holds it", () => {
  expect(targetAt(REGIONS, 5, 21)).toEqual({ on: "row", index: 1 });
  expect(targetAt(REGIONS, 6, 2)).toEqual({ on: "list" });
});

test("a cell outside every region belongs to none", () => {
  expect(targetAt(REGIONS, 3, 2)).toBeUndefined();
  expect(targetAt(REGIONS, 4, 22)).toBeUndefined();
  expect(targetAt(REGIONS, 7, 2)).toBeUndefined();
  expect(targetAt(REGIONS, 4, 1)).toBeUndefined();
});
