import type { Origin } from "../../src/stash/draft.ts";
import type { Origins } from "../../src/stash/origins.ts";

export class OriginsStub implements Origins {
  constructor(private readonly origin: Origin) {}

  async now(): Promise<Origin> {
    return this.origin;
  }
}
