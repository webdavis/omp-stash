export type PutOutcome = "stashed" | "refused" | "failed";

export interface PromptStash {
  put(): Promise<PutOutcome>;
}
