import type { CommandRunner } from "./command-runner.ts";
import type { Project } from "./draft.ts";
import type { ProjectDetector } from "./project-detector.ts";

const TOPLEVEL_ARGS = ["rev-parse", "--show-toplevel"];
const BRANCH_ARGS = ["symbolic-ref", "--short", "-q", "HEAD"];
const COMMON_ARGS = ["rev-parse", "--path-format=absolute", "--git-common-dir"];
const REMOTE_ARGS = ["config", "--get", "remote.origin.url"];
const PASSWORD = /\/\/([^/@:]*):[^/@]*@/;

export class GitProjectDetector implements ProjectDetector {
  constructor(
    private readonly runner: CommandRunner,
    private readonly timeoutMs: number,
  ) {}

  async detect(path: string): Promise<Project | undefined> {
    const root = await this.git(path, TOPLEVEL_ARGS);
    if (!root) return undefined;
    const branch = await this.git(path, BRANCH_ARGS);
    const repo = await this.git(path, COMMON_ARGS);
    const remote = await this.git(path, REMOTE_ARGS);
    return {
      root,
      name: root.split("/").at(-1)!,
      ...(branch && { branch }),
      ...(repo && { repo }),
      ...(remote && { remote: remote.replace(PASSWORD, "//$1@") }),
    };
  }

  private async git(cwd: string, args: string[]): Promise<string> {
    const result = await this.runner.run("git", args, { cwd, timeoutMs: this.timeoutMs });
    return result.ok ? result.stdout.trim() : "";
  }
}
