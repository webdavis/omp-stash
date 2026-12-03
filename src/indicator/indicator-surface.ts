import type { IndicatorRow } from "./indicator.ts";
import type { Placement } from "../settings/stash-settings.ts";

export interface IndicatorSurface {
  show(rows: IndicatorRow[], placement: Placement): void;
  hide(): void;
}
