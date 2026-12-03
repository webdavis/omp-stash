import type { Environment } from "./environment.ts";
import type { PathLabel } from "./path-label.ts";

export function homePathLabelOf(path: string, home: string | undefined): string {
  if (!home) return path;
  if (path === home || path.startsWith(`${home}/`)) return `~${path.slice(home.length)}`;
  return path;
}

export class HomePathLabel implements PathLabel {
  constructor(private readonly environment: Environment) {}

  of(path: string): string {
    return homePathLabelOf(path, this.environment.get("HOME"));
  }
}
