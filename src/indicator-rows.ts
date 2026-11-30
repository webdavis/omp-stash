import type { IndicatorRow, IndicatorSnapshot } from "./indicator.ts";
import type { Placement, View } from "./stash-settings.ts";

export interface IndicatorRows {
  rowsFor(snapshot: IndicatorSnapshot, options: { view: View; placement: Placement; listSize: number }): IndicatorRow[];
}
