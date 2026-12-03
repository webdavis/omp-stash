import type { IndicatorRow, IndicatorSnapshot } from "../../src/indicator/indicator.ts";
import type { IndicatorOptions, IndicatorRows } from "../../src/indicator/indicator-rows.ts";

export class IndicatorRowsSpy implements IndicatorRows {
  readonly snapshots: IndicatorSnapshot[] = [];
  readonly options: IndicatorOptions[] = [];
  readonly times: Date[] = [];

  constructor(
    public rows: IndicatorRow[],
    private readonly needed: number,
  ) {}

  draftsNeeded(): number {
    return this.needed;
  }

  rowsFor(snapshot: IndicatorSnapshot, options: IndicatorOptions, now: Date): IndicatorRow[] {
    this.snapshots.push(snapshot);
    this.options.push(options);
    this.times.push(now);
    return this.rows;
  }
}
