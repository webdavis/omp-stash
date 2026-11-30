import type { Age } from "./age.ts";
import type { ContextLabel } from "./context-label.ts";
import type { Draft } from "./draft.ts";
import type { IndicatorRows } from "./indicator-rows.ts";
import type { IndicatorRow, IndicatorSnapshot } from "./indicator.ts";
import type { Placement, View } from "./stash-settings.ts";

export class ViewIndicatorRows implements IndicatorRows {
  constructor(
    private readonly age: Age,
    private readonly context: ContextLabel,
  ) {}

  rowsFor(
    snapshot: IndicatorSnapshot,
    options: { view: View; placement: Placement; listSize: number },
  ): IndicatorRow[] {
    return [];
  }
}
