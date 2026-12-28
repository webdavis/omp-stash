import type { Draft } from "../draft/draft.ts";

export type NewestOutcome = "restored" | "nothing stashed" | "prompt taken";
export type RestoreHow = "insert" | "prepend" | "append";
export type ChosenOutcome = "removed" | "changed in stash" | "failed";

export interface DraftRestore {
  newest(): Promise<Draft | undefined>;
  newestIntoBlankPrompt(): Promise<NewestOutcome>;
  chosen(draft: Draft, how: RestoreHow): ChosenOutcome;
}
