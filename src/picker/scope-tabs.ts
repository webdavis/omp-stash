import type { GlyphPreset } from "./glyphs.ts";
import type { PickerSnapshot } from "./picker.ts";
import type { Scope } from "../draft/scope.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

export type ScopeTabPlace = { scope: Scope; left: number; width: number };

const LABELS: Record<Scope, string> = { path: "This folder", project: "This project", all: "Everywhere" };
const SHORT_LABELS: Record<Scope, string> = { path: "Folder", project: "Project", all: "All" };
const BETWEEN: Span = { t: " " };
const LEFT_CAP = "\ue0b6";
const RIGHT_CAP = "\ue0b4";

export function scopeTabsOf(
  scopes: PickerSnapshot["scopes"],
  current: Scope,
  preset: GlyphPreset,
  width: number,
  cutter: TextCutter,
): Span[] {
  const labels = labelsFitting(scopes, preset, width, cutter);
  return scopes.flatMap(({ scope, count }, index) => {
    const tab = tabOf(`${labels[scope]} ${count}`, scope === current ? "tabOn" : "tabOff", preset);
    return index > 0 ? [BETWEEN, ...tab] : tab;
  });
}

export function scopeTabPlacesOf(
  scopes: PickerSnapshot["scopes"],
  preset: GlyphPreset,
  width: number,
  cutter: TextCutter,
): ScopeTabPlace[] {
  return placesOf(scopes, labelsFitting(scopes, preset, width, cutter), preset, cutter);
}

function labelsFitting(
  scopes: PickerSnapshot["scopes"],
  preset: GlyphPreset,
  width: number,
  cutter: TextCutter,
): Record<Scope, string> {
  const last = placesOf(scopes, LABELS, preset, cutter).at(-1);
  return last && last.left + last.width > width ? SHORT_LABELS : LABELS;
}

function placesOf(
  scopes: PickerSnapshot["scopes"],
  labels: Record<Scope, string>,
  preset: GlyphPreset,
  cutter: TextCutter,
): ScopeTabPlace[] {
  let left = 0;
  return scopes.map(({ scope, count }) => {
    const tab = tabOf(`${labels[scope]} ${count}`, "tabOff", preset);
    const width = tab.reduce((sum, span) => sum + cutter.widthOf(span.t), 0);
    const place = { scope, left, width };
    left += width + cutter.widthOf(BETWEEN.t);
    return place;
  });
}

function tabOf(label: string, colour: "tabOn" | "tabOff", preset: GlyphPreset): Span[] {
  const text = `${colour}Text bg:${colour}`;
  return preset === "nerd"
    ? [
        { t: LEFT_CAP, s: `${colour} bg:fill` },
        { t: label, s: text },
        { t: RIGHT_CAP, s: `${colour} bg:fill` },
      ]
    : [{ t: ` ${label} `, s: text }];
}
