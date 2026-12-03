import type { CommandRunner } from "../../src/place/command-runner.ts";

export type Answers = Record<string, { ok: boolean; stdout: string }>;

export class CommandRunnerSpy implements CommandRunner {
  readonly messages: string[] = [];

  constructor(private readonly answers: Answers) {}

  async run(command: string, args: string[], options: { cwd: string; timeoutMs: number }) {
    this.messages.push(`${command} ${args.join(" ")} in ${options.cwd} within ${options.timeoutMs}`);
    return this.answers[args.join(" ")] ?? { ok: false, stdout: "" };
  }
}
