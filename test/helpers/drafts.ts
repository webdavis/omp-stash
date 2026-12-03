import type { Draft, NewDraft, Origin } from "../../src/draft/draft.ts";

export function newDraft(text: string, origin: Origin = {}): NewDraft {
  return { text, origin };
}

export function draft(id: number, text: string, stashedAt?: Date): Draft {
  return stashedAt ? { id, text, stashedAt, origin: {} } : { id, text, origin: {} };
}
