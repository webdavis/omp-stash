import type { Environment } from "./environment.ts";
import type { PathLabel } from "./path-label.ts";

export class HomePathLabel implements PathLabel {
  constructor(private readonly environment: Environment) {}

  of(path: string): string {
    const home = this.environment.get("HOME");
    if (!home) return path;
    if (path === home || path.startsWith(`${home}/`)) return `~${path.slice(home.length)}`;
    return path;
  }
}
