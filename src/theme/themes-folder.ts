import type { Environment } from "../place/environment.ts";

export function themesFolderOf(environment: Pick<Environment, "get">): string {
  const agent =
    environment.get("PI_CODING_AGENT_DIR") ||
    `${environment.get("HOME")}/${environment.get("PI_CONFIG_DIR") || ".omp"}/agent`;
  return `${agent}/omp-stash/themes`;
}
