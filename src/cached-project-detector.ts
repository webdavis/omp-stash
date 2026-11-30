import type { Clock } from "./clock.ts";
import type { Project } from "./draft.ts";
import type { ProjectDetector } from "./project-detector.ts";

export class CachedProjectDetector implements ProjectDetector {
  constructor(
    private readonly detector: ProjectDetector,
    private readonly clock: Clock,
    private readonly ttlMs: number,
  ) {}

  async detect(path: string): Promise<Project | undefined> {
    return this.detector.detect(path);
  }
}
