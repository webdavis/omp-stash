import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import type { CommandRunner } from "./command-runner.ts";

export class OmpCommandRunner implements CommandRunner {
  constructor(private readonly exec: ExtensionAPI["exec"]) {}

  async run(
    command: string,
    args: string[],
    options: { cwd: string; timeoutMs: number },
  ): Promise<{ ok: boolean; stdout: string }> {
    try {
      const result = await this.exec(command, args, { cwd: options.cwd, timeout: options.timeoutMs });
      return { ok: result.code === 0 && !result.killed, stdout: result.stdout };
    } catch {
      return { ok: false, stdout: "" };
    }
  }
}
