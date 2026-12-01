import type { Age } from "./age.ts";
import type { Draft } from "./draft.ts";
import type { IndicatorOptions, IndicatorRows } from "./indicator-rows.ts";
import type { IndicatorRow, IndicatorSnapshot } from "./indicator.ts";
import type { View } from "./stash-settings.ts";

const SEPARATOR = " · ";
const BLANK_ROW: IndicatorRow = { kind: "blank", text: "" };

type ViewRows = {
  draftsNeeded(listSize: number): number;
  rows(snapshot: IndicatorSnapshot, listSize: number): IndicatorRow[];
};

function firstLineOf(text: string): string {
  return text.split("\n", 1)[0];
}

function keysOf(snapshot: IndicatorSnapshot): string {
  return `${snapshot.stashKey} stash${SEPARATOR}${snapshot.pickKey} pick`;
}

function autoOf(snapshot: IndicatorSnapshot): string {
  return `auto ${snapshot.autoRestore ? "on" : "off"}`;
}

export class ViewIndicatorRows implements IndicatorRows {
  private readonly views: Record<View, ViewRows> = {
    list: {
      draftsNeeded: (listSize) => listSize,
      rows: (snapshot, listSize) => this.list(snapshot, listSize),
    },
    summary: { draftsNeeded: () => 1, rows: (snapshot) => [this.summary(snapshot)] },
    preview: { draftsNeeded: () => 1, rows: (snapshot) => [this.preview(snapshot)] },
  };

  constructor(private readonly age: Age) {}

  draftsNeeded(options: IndicatorOptions): number {
    return this.views[options.view].draftsNeeded(options.listSize);
  }

  rowsFor(snapshot: IndicatorSnapshot, options: IndicatorOptions): IndicatorRow[] {
    if (snapshot.count === 0) return [];
    const rows = this.views[options.view].rows(snapshot, options.listSize);
    return options.placement === "above" ? [...rows, BLANK_ROW] : rows;
  }

  private list(snapshot: IndicatorSnapshot, listSize: number): IndicatorRow[] {
    const header: IndicatorRow = { kind: "header", text: `stash ${snapshot.count}${SEPARATOR}${keysOf(snapshot)}` };
    return [header, ...snapshot.drafts.slice(0, listSize).map((draft, index) => this.draftRow(draft, index))];
  }

  private summary(snapshot: IndicatorSnapshot): IndicatorRow {
    const age = this.age.since(snapshot.drafts[0]?.stashedAt);
    return {
      kind: "summary",
      text: [`stash: ${snapshot.count}`, `newest ${age}`, keysOf(snapshot), autoOf(snapshot)].join(SEPARATOR),
    };
  }

  private preview(snapshot: IndicatorSnapshot): IndicatorRow {
    const newest = snapshot.drafts.at(0);
    if (newest === undefined) return this.summary(snapshot);
    const age = this.age.since(newest.stashedAt);
    return {
      kind: "preview",
      text: [
        `stash: ${snapshot.count}`,
        `newest ${age}: ${firstLineOf(newest.text)}`,
        keysOf(snapshot),
        autoOf(snapshot),
      ].join(SEPARATOR),
    };
  }

  private draftRow(draft: Draft, index: number): IndicatorRow {
    return { kind: "draft", text: `${index + 1} ${this.age.since(draft.stashedAt)} ${firstLineOf(draft.text)}` };
  }
}
