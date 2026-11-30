import type { Draft } from "./draft.ts";

export interface PendingDeletes {
  delete(draft: Draft): void;
  undo(): Draft | undefined;
  has(id: number): boolean;
  ids(): number[];
}
