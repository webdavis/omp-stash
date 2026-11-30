import type { Draft } from "./draft.ts";
import type { PendingDeletes } from "./pending-deletes.ts";

export class BufferedPendingDeletes implements PendingDeletes {
  private readonly pending: Draft[] = [];

  ids(): number[] {
    return this.pending.map((draft) => draft.id);
  }

  delete(draft: Draft): void {
    this.pending.push(draft);
  }

  undo(): Draft | undefined {
    return this.pending.pop();
  }

  has(id: number): boolean {
    return this.pending.some((draft) => draft.id === id);
  }
}
