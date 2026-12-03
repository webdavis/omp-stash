import type { CommandRunner } from "./command-runner.ts";
import { type Project, projectAt } from "../stash/draft.ts";
import type { ProjectDetector } from "./project-detector.ts";
import { remoteWithoutCredentials } from "./remote-without-credentials.ts";

const TOPLEVEL_ARGS = ["rev-parse", "--show-toplevel"];
const BRANCH_ARGS = ["symbolic-ref", "--short", "-q", "HEAD"];
const COMMON_ARGS = ["rev-parse", "--path-format=absolute", "--git-common-dir"];
const REMOTE_ARGS = ["config", "--get", "remote.origin.url"];

export class GitProjectDetector implements ProjectDetector {
  constructor(
    private readonly runner: CommandRunner,
    private readonly timeoutMs: number,
  ) {}

  async detect(path: string): Promise<Project | undefined> {
    const [root, branch, repo, remote] = await Promise.all([
      this.git(path, TOPLEVEL_ARGS),
      this.git(path, BRANCH_ARGS),
      this.git(path, COMMON_ARGS),
      this.git(path, REMOTE_ARGS),
    ]);
    if (!root) return undefined;
    return {
      ...projectAt(root),
      ...(branch && { branch }),
      ...(repo && { repo }),
      ...(remote && { remote: remoteWithoutCredentials(remote) }),
    };
  }

  private async git(cwd: string, args: string[]): Promise<string> {
    const result = await this.runner.run("git", args, { cwd, timeoutMs: this.timeoutMs });
    return result.ok ? result.stdout.trim() : "";
  }
}
