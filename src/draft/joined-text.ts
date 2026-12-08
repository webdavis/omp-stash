import type { Draft } from "./draft.ts";

const BETWEEN_DRAFTS = "\n\n";

export function joinedTextOf(drafts: readonly Draft[]): string {
  return drafts.map((draft) => draft.text).join(BETWEEN_DRAFTS);
}
