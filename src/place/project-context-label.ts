import type { Origin } from "../draft/draft.ts";
import { homePathLabelOf } from "./home-path-label.ts";
import { SEPARATOR } from "./row-text.ts";

export function projectContextLabelOf(origin: Origin, home: string | undefined): string {
  const project = origin.project;
  if (project) return project.branch ? `${project.name}${SEPARATOR}${project.branch}` : project.name;
  if (origin.path === undefined) return "";
  return homePathLabelOf(origin.path, home);
}
