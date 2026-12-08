import type { PickerSnapshot } from "./picker.ts";
import type { Scope } from "../draft/scope.ts";
import type { Span } from "./span.ts";

const LABELS: Record<Scope, string> = { path: "This folder", project: "This project", all: "Everywhere" };
const BETWEEN: Span = { t: " " };

export function scopeTabsOf(scopes: PickerSnapshot["scopes"], current: Scope): Span[] {
  return scopes.flatMap(({ scope, count }, index) => {
    const style = scope === current ? "tabOnText bg:tabOn" : "tabOffText bg:tabOff";
    const tab = { t: ` ${LABELS[scope]} ${count} `, s: style };
    return index > 0 ? [BETWEEN, tab] : [tab];
  });
}
