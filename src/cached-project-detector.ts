import type { Clock } from "./clock.ts";
import type { ProjectDetector } from "./project-detector.ts";

export class CachedProjectDetector {
  constructor(
    private readonly detector: ProjectDetector,
    private readonly clock: Clock,
    private readonly ttlMs: number,
  ) {}
}
