import type { ContextLabel } from "./context-label.ts";
import type { Origin } from "./draft.ts";
import type { PathLabel } from "./path-label.ts";
import { SEPARATOR } from "./row-text.ts";

export class ProjectContextLabel implements ContextLabel {
  constructor(private readonly paths: PathLabel) {}

  of(origin: Origin): string {
    const project = origin.project;
    if (project) return project.branch ? `${project.name}${SEPARATOR}${project.branch}` : project.name;
    if (origin.path === undefined) return "";
    return this.paths.of(origin.path);
  }
}
