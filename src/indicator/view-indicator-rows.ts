import type { IndicatorOptions, IndicatorRows } from "./indicator-rows.ts";
import type { IndicatorRow, IndicatorSnapshot } from "./indicator.ts";
import { relativeAgeOf } from "../picker/relative-age.ts";
import { SEPARATOR, firstLineOf } from "../place/row-text.ts";
import type { View } from "../settings/stash-settings.ts";

const BLANK_ROW: IndicatorRow = { kind: "blank", text: "" };

type ViewRows = {
  draftsNeeded(listSize: number): number;
  rows(snapshot: IndicatorSnapshot, listSize: number, now: Date): IndicatorRow[];
};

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
      rows: (snapshot, listSize, now) => this.list(snapshot, listSize, now),
    },
    summary: { draftsNeeded: () => 1, rows: (snapshot, _, now) => [this.summary(snapshot, now)] },
    preview: { draftsNeeded: () => 1, rows: (snapshot, _, now) => [this.preview(snapshot, now)] },
  };

  draftsNeeded(options: IndicatorOptions): number {
    return this.views[options.view].draftsNeeded(options.listSize);
  }

  rowsFor(snapshot: IndicatorSnapshot, options: IndicatorOptions, now: Date): IndicatorRow[] {
    if (snapshot.count === 0) return [];
    const rows = this.views[options.view].rows(snapshot, options.listSize, now);
    return options.placement === "above" ? [...rows, BLANK_ROW] : rows;
  }

  private list(snapshot: IndicatorSnapshot, listSize: number, now: Date): IndicatorRow[] {
    const header: IndicatorRow = { kind: "header", text: `stash ${snapshot.count}${SEPARATOR}${keysOf(snapshot)}` };
    const drafts = snapshot.drafts.slice(0, listSize);
    const leads = drafts.map((draft, index) => `${index + 1} ${relativeAgeOf(draft.stashedAt, now)}`);
    const width = Math.max(0, ...leads.map((lead) => lead.length));
    const rows = drafts.map((draft, index): IndicatorRow => ({
      kind: "draft",
      lead: leads[index].padEnd(width),
      text: firstLineOf(draft.text),
    }));
    return [header, ...rows];
  }

  private summary(snapshot: IndicatorSnapshot, now: Date): IndicatorRow {
    const age = relativeAgeOf(snapshot.drafts[0]?.stashedAt, now);
    return {
      kind: "summary",
      text: [`stash: ${snapshot.count}`, `newest ${age}`, keysOf(snapshot), autoOf(snapshot)].join(SEPARATOR),
    };
  }

  private preview(snapshot: IndicatorSnapshot, now: Date): IndicatorRow {
    const newest = snapshot.drafts.at(0);
    if (newest === undefined) return this.summary(snapshot, now);
    const age = relativeAgeOf(newest.stashedAt, now);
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
}
