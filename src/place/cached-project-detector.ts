import type { Clock } from "../clock/clock.ts";
import type { Project } from "../draft/draft.ts";
import { isFresh } from "./cache-freshness.ts";
import type { ProjectDetector } from "./project-detector.ts";

export class CachedProjectDetector implements ProjectDetector {
  private readonly known = new Map<string, { project: Project | undefined; at: number }>();

  constructor(
    private readonly detector: ProjectDetector,
    private readonly clock: Clock,
    private readonly ttlMs: number,
  ) {}

  async detect(path: string): Promise<Project | undefined> {
    const now = this.clock.now().getTime();
    const known = this.known.get(path);
    if (known && isFresh(known.at, now, this.ttlMs)) return known.project;
    const project = await this.detector.detect(path);
    for (const [knownPath, entry] of this.known) {
      if (!isFresh(entry.at, now, this.ttlMs)) this.known.delete(knownPath);
    }
    this.known.set(path, { project, at: now });
    return project;
  }
}
