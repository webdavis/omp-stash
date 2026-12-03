import type { Origin } from "../../src/draft.ts";
import type { Origins } from "../../src/origins.ts";

export class OriginsStub implements Origins {
  constructor(private readonly origin: Origin) {}

  async now(): Promise<Origin> {
    return this.origin;
  }
}
