import type { PathLabel } from "./path-label.ts";

export class ProjectContextLabel {
  constructor(private readonly paths: PathLabel) {}
}
