import type { Draft } from "../draft/draft.ts";

export type NewestOutcome = "restored" | "nothing stashed" | "prompt taken";
export type RestoreHow = "insert" | "prepend" | "append";

export interface DraftRestore {
  newestIntoBlankPrompt(): Promise<NewestOutcome>;
  chosen(draft: Draft, how: RestoreHow): void;
}
