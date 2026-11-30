import type { Draft } from "./draft.ts";

export class DeleteBuffer {
  private readonly pending: Draft[] = [];

  ids(): number[] {
    return [];
  }

  delete(draft: Draft): void {
    this.pending.push(draft);
  }

  has(id: number): boolean {
    return this.pending.some((draft) => draft.id === id);
  }
}
