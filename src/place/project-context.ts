import type { Origin } from "../draft/draft.ts";
import { homePathLabelOf } from "./home-path-label.ts";

export type ProjectContext = { place: string; branch?: string };

export function projectContextOf(origin: Origin, home: string | undefined): ProjectContext {
  const project = origin.project;
  if (project) return project.branch ? { place: project.name, branch: project.branch } : { place: project.name };
  return { place: origin.path === undefined ? "" : homePathLabelOf(origin.path, home) };
}
