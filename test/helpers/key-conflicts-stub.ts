import type { KeyConflicts } from "../../src/keys/key-conflicts.ts";

export class KeyConflictsStub implements KeyConflicts {
  constructor(private readonly holders: Record<string, string>) {}

  holderOf(key: string): string | undefined {
    return this.holders[key];
  }
}
