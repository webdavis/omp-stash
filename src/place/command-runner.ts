export interface CommandRunner {
  run(
    command: string,
    args: string[],
    options: { cwd: string; timeoutMs: number },
  ): Promise<{ ok: boolean; stdout: string }>;
}
