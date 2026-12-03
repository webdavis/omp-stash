import type { StashPath } from "../../src/stash-file/stash-path.ts";

export class StashPathStub implements StashPath {
  constructor(private readonly path: string) {}

  get(): string {
    return this.path;
  }
}
