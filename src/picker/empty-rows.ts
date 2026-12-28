import type { PickerSnapshot } from "./picker.ts";
import type { Scope } from "../draft/scope.ts";
import type { Span } from "./span.ts";

const INDENT: Span = { t: "  " };
const BACKSPACE: Span = { t: "backspace", s: "key" };
const LOOKS_EVERYWHERE: Span = { t: " looks everywhere.", s: "muted" };

export function emptyRowsOf(
  empty: NonNullable<PickerSnapshot["empty"]>,
  query: string,
  scope: Scope,
  scopeKey: string,
): Span[][] {
  const everywhere = scope === "all";
  const scopeTip = { t: scopeKey, s: "key" };
  if (empty === "nothing stashed") {
    if (everywhere) return [[{ t: "  Nothing stashed.", s: "text" }]];
    return [[{ t: "  Nothing stashed here.", s: "text" }], [INDENT, scopeTip, LOOKS_EVERYWHERE]];
  }
  const widen = everywhere
    ? [BACKSPACE, { t: " widens the filter.", s: "muted" }]
    : [BACKSPACE, { t: " widens the filter, ", s: "muted" }, scopeTip, LOOKS_EVERYWHERE];
  return [[{ t: `  No draft matches "${query}".`, s: "text" }], [INDENT, ...widen]];
}
