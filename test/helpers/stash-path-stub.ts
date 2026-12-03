import type { StashPath } from "../../src/database/stash-path.ts";

export class StashPathStub implements StashPath {
  constructor(private readonly path: string) {}

  get(): string {
    return this.path;
  }
}
