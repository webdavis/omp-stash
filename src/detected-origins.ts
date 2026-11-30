import type { ProjectDetector } from "./project-detector.ts";
import type { Workplace } from "./workplace.ts";

export class DetectedOrigins {
  constructor(
    private readonly workplace: Workplace,
    private readonly detector: ProjectDetector,
  ) {}
}
