import type { ContextLabel } from "./context-label.ts";
import type { Origin } from "./draft.ts";
import { homePathLabelOf } from "./home-path-label.ts";
import type { PathLabel } from "./path-label.ts";
import { SEPARATOR } from "./row-text.ts";

export function projectContextLabelOf(origin: Origin, home: string | undefined): string {
  return contextLabelOf(origin, (path) => homePathLabelOf(path, home));
}

function contextLabelOf(origin: Origin, pathLabelOf: (path: string) => string): string {
  const project = origin.project;
  if (project) return project.branch ? `${project.name}${SEPARATOR}${project.branch}` : project.name;
  if (origin.path === undefined) return "";
  return pathLabelOf(origin.path);
}

export class ProjectContextLabel implements ContextLabel {
  constructor(private readonly paths: PathLabel) {}

  of(origin: Origin): string {
    return contextLabelOf(origin, (path) => this.paths.of(path));
  }
}
