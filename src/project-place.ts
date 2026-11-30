import type { CurrentPlace } from "./current-place.ts";
import type { ProjectDetector } from "./project-detector.ts";
import type { Place } from "./scope.ts";
import type { Workplace } from "./workplace.ts";

export class ProjectPlace implements CurrentPlace {
  constructor(
    private readonly workplace: Workplace,
    private readonly detector: ProjectDetector,
  ) {}

  async now(): Promise<Place> {
    const path = this.workplace.path();
    return { path, projectKey: path };
  }
}
