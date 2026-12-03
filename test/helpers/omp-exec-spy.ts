import type { ExecOptions, ExecResult } from "@oh-my-pi/pi-coding-agent";

export class OmpExecSpy {
  readonly messages: string[] = [];
  result: ExecResult = { stdout: "", stderr: "", code: 0, killed: false };
  failure: Error | undefined;

  exec = async (command: string, args: string[], options?: ExecOptions): Promise<ExecResult> => {
    this.messages.push(`exec ${command} ${args.join(" ")} cwd ${options?.cwd} timeout ${options?.timeout}`);
    if (this.failure) throw this.failure;
    return this.result;
  };
}
