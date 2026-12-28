import type { GlyphPreset } from "./glyphs.ts";
import type { PickerSnapshot } from "./picker.ts";
import type { Scope } from "../draft/scope.ts";
import type { Span } from "./span.ts";

const LABELS: Record<Scope, string> = { path: "This folder", project: "This project", all: "Everywhere" };
const BETWEEN: Span = { t: " " };
const LEFT_CAP = "\ue0b6";
const RIGHT_CAP = "\ue0b4";

export function scopeTabsOf(scopes: PickerSnapshot["scopes"], current: Scope, preset: GlyphPreset): Span[] {
  return scopes.flatMap(({ scope, count }, index) => {
    const colour = scope === current ? "tabOn" : "tabOff";
    const label = `${LABELS[scope]} ${count}`;
    const text = `${colour}Text bg:${colour}`;
    const tab =
      preset === "nerd"
        ? [
            { t: LEFT_CAP, s: `${colour} bg:fill` },
            { t: label, s: text },
            { t: RIGHT_CAP, s: `${colour} bg:fill` },
          ]
        : [{ t: ` ${label} `, s: text }];
    return index > 0 ? [BETWEEN, ...tab] : tab;
  });
}
