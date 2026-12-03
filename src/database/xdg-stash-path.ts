import type { Environment } from "../place/environment.ts";
import type { StashPath } from "./stash-path.ts";

export class XdgStashPath implements StashPath {
  constructor(private readonly environment: Pick<Environment, "get">) {}

  get(): string {
    const configured = this.environment.get("XDG_DATA_HOME");
    const dataHome = configured?.startsWith("/") ? configured : `${this.environment.get("HOME")}/.local/share`;
    return `${dataHome}/omp-stash/stash.db`;
  }
}
