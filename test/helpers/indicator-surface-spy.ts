import type { IndicatorRow } from "../../src/indicator/indicator.ts";
import type { IndicatorSurface } from "../../src/indicator/indicator-surface.ts";
import type { Placement } from "../../src/settings/stash-settings.ts";

export class IndicatorSurfaceSpy implements IndicatorSurface {
  readonly messages: string[] = [];

  show(rows: IndicatorRow[], placement: Placement): void {
    this.messages.push(`show ${rows.map((row) => row.text).join("|")} ${placement}`);
  }

  hide(): void {
    this.messages.push("hide");
  }
}
