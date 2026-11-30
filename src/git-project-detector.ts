import type { CommandRunner } from "./command-runner.ts";
import type { Project } from "./draft.ts";
import type { ProjectDetector } from "./project-detector.ts";

const TOPLEVEL_ARGS = ["rev-parse", "--show-toplevel"];
const BRANCH_ARGS = ["symbolic-ref", "--short", "-q", "HEAD"];

export class GitProjectDetector implements ProjectDetector {
  constructor(
    private readonly runner: CommandRunner,
    private readonly timeoutMs: number,
  ) {}

  async detect(path: string): Promise<Project | undefined> {
    const root = await this.git(path, TOPLEVEL_ARGS);
    const branch = await this.git(path, BRANCH_ARGS);
    return {
      root,
      name: root.split("/").at(-1)!,
      ...(branch && { branch }),
    };
  }

  private async git(cwd: string, args: string[]): Promise<string> {
    const result = await this.runner.run("git", args, { cwd, timeoutMs: this.timeoutMs });
    return result.ok ? result.stdout.trim() : "";
  }
}
