import type { Environment } from "./environment.ts";
import type { StashPath } from "./stash-path.ts";

export class XdgStashPath implements StashPath {
  constructor(private readonly environment: Pick<Environment, "get">) {}

  get(): string {
    return `${this.environment.get("XDG_DATA_HOME")}/omp-stash/stash.db`;
  }
}
