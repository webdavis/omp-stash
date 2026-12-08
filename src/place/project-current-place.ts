import type { CurrentPlace } from "./current-place.ts";
import type { ProjectDetector } from "./project-detector.ts";
import type { Place } from "../draft/scope.ts";
import type { Workplace } from "./workplace.ts";

export class ProjectCurrentPlace implements CurrentPlace {
  constructor(
    private readonly workplace: Workplace,
    private readonly detector: ProjectDetector,
  ) {}

  async now(): Promise<Place> {
    const path = this.workplace.path();
    const project = await this.detector.detect(path);
    return { path, projectKey: project?.root ?? path, ...(project?.repo && { repo: project.repo }) };
  }
}
