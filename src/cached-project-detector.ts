import type { Clock } from "./clock.ts";
import type { Project } from "./draft.ts";
import type { ProjectDetector } from "./project-detector.ts";

export class CachedProjectDetector implements ProjectDetector {
  private known: { project: Project | undefined; at: number } | undefined;

  constructor(
    private readonly detector: ProjectDetector,
    private readonly clock: Clock,
    private readonly ttlMs: number,
  ) {}

  async detect(path: string): Promise<Project | undefined> {
    const now = this.clock.now().getTime();
    if (this.known && now - this.known.at < this.ttlMs) return this.known.project;
    this.known = { project: await this.detector.detect(path), at: now };
    return this.known.project;
  }
}
