import type { Environment } from "./environment.ts";
import type { StashPath } from "./stash-path.ts";

export class XdgStashPath implements StashPath {
  constructor(private readonly environment: Pick<Environment, "get">) {}

  get(): string {
    const dataHome = this.environment.get("XDG_DATA_HOME") ?? `${this.environment.get("HOME")}/.local/share`;
    return `${dataHome}/omp-stash/stash.db`;
  }
}
