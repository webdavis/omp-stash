import type { Project } from "../stash/draft.ts";

export interface ProjectDetector {
  detect(path: string): Promise<Project | undefined>;
}
