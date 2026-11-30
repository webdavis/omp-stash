import type { ProjectDetector } from "./project-detector.ts";
import type { Workplace } from "./workplace.ts";

export class ProjectPlace {
  constructor(
    private readonly workplace: Workplace,
    private readonly detector: ProjectDetector,
  ) {}
}
