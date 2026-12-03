import type { Origin } from "../stash/draft.ts";
import type { Origins } from "../stash/origins.ts";
import type { ProjectDetector } from "./project-detector.ts";
import type { Workplace } from "./workplace.ts";

export class DetectedOrigins implements Origins {
  constructor(
    private readonly workplace: Workplace,
    private readonly detector: ProjectDetector,
  ) {}

  async now(): Promise<Origin> {
    const path = this.workplace.path();
    const project = await this.detector.detect(path);
    const session = this.workplace.sessionId();
    const profile = this.workplace.profile();
    return { path, ...(project && { project }), ...(session && { session }), ...(profile && { profile }) };
  }
}
