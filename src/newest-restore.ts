export type NewestRestored = "restored" | "nothing stashed" | "prompt taken";

export interface NewestRestore {
  intoBlankPrompt(): Promise<NewestRestored>;
}
