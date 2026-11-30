import type { Clock } from "./clock.ts";
import type { Project } from "./draft.ts";
import type { ProjectDetector } from "./project-detector.ts";

export class CachedProjectDetector implements ProjectDetector {
  private known: Project | undefined;

  constructor(
    private readonly detector: ProjectDetector,
    private readonly clock: Clock,
    private readonly ttlMs: number,
  ) {}

  async detect(path: string): Promise<Project | undefined> {
    if (this.known) return this.known;
    this.known = await this.detector.detect(path);
    return this.known;
  }
}
