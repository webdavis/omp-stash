import type { Origin } from "../../src/draft/draft.ts";
import type { Origins } from "../../src/stash/origins.ts";

export class OriginsStub implements Origins {
  constructor(
    private readonly origin: Origin,
    private readonly whileAsked: () => void = () => {},
  ) {}

  async now(): Promise<Origin> {
    this.whileAsked();
    return this.origin;
  }
}
