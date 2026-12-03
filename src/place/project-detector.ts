import type { Project } from "../draft/draft.ts";

export interface ProjectDetector {
  detect(path: string): Promise<Project | undefined>;
}
