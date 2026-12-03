import type { IndicatorRow, IndicatorSnapshot } from "./indicator.ts";
import type { Placement, View } from "../settings/stash-settings.ts";

export type IndicatorOptions = { view: View; placement: Placement; listSize: number };

export interface IndicatorRows {
  draftsNeeded(options: IndicatorOptions): number;
  rowsFor(snapshot: IndicatorSnapshot, options: IndicatorOptions, now: Date): IndicatorRow[];
}
