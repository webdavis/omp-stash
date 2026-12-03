import type { Project } from "../../src/stash/draft.ts";
import type { ProjectDetector } from "../../src/place/project-detector.ts";

export class ProjectDetectorSpy implements ProjectDetector {
  readonly messages: string[] = [];

  constructor(private readonly answers: Record<string, Project | undefined>) {}

  async detect(path: string): Promise<Project | undefined> {
    this.messages.push(`detect ${path}`);
    return this.answers[path];
  }
}
