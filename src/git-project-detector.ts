import type { CommandRunner } from "./command-runner.ts";

export class GitProjectDetector {
  constructor(
    private readonly runner: CommandRunner,
    private readonly timeoutMs: number,
  ) {}
}
