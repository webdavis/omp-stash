import type { Age } from "./age.ts";
import type { ContextLabel } from "./context-label.ts";
import type { Draft } from "./draft.ts";
import type { IndicatorRows } from "./indicator-rows.ts";
import type { IndicatorRow, IndicatorSnapshot } from "./indicator.ts";
import type { Placement, View } from "./stash-settings.ts";

const SEPARATOR = " · ";

const BLANK_ROW: IndicatorRow = { kind: "blank", text: "" };

export class ViewIndicatorRows implements IndicatorRows {
  constructor(
    private readonly age: Age,
    private readonly context: ContextLabel,
  ) {}

  rowsFor(
    snapshot: IndicatorSnapshot,
    options: { view: View; placement: Placement; listSize: number },
  ): IndicatorRow[] {
    if (snapshot.count === 0) return [];
    const rows = this.rowsOf(snapshot, options);
    return options.placement === "above" ? [...rows, BLANK_ROW] : rows;
  }

  private rowsOf(
    snapshot: IndicatorSnapshot,
    options: { view: View; placement: Placement; listSize: number },
  ): IndicatorRow[] {
    const keys = `${snapshot.stashKey} stash${SEPARATOR}${snapshot.pickKey} pick`;
    const newest = snapshot.drafts[0];
    const age = this.age.since(newest?.stashedAt);
    const auto = `auto ${snapshot.autoRestore ? "on" : "off"}`;
    if (options.view === "preview") {
      const first = newest.text.split("\n", 1)[0];
      return [
        {
          kind: "preview",
          text: `stash: ${snapshot.count}${SEPARATOR}newest ${age}: ${first}${SEPARATOR}${keys}${SEPARATOR}${auto}`,
        },
      ];
    }
    if (options.view === "summary") {
      return [
        {
          kind: "summary",
          text: `stash: ${snapshot.count}${SEPARATOR}newest ${age}${SEPARATOR}${keys}${SEPARATOR}${auto}`,
        },
      ];
    }
    const header: IndicatorRow = { kind: "header", text: `stash ${snapshot.count}${SEPARATOR}${keys}` };
    const shown = snapshot.drafts.slice(0, options.listSize);
    const drafts = shown.map((draft, index) => this.draftRow(draft, index));
    return [header, ...drafts];
  }

  private draftRow(draft: Draft, index: number): IndicatorRow {
    return { kind: "draft", text: `${index + 1} ${this.age.since(draft.stashedAt)} ${draft.text.split("\n", 1)[0]}` };
  }
}
