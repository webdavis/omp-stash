import { expect, test } from "bun:test";
import type { ExecOptions, ExecResult } from "@oh-my-pi/pi-coding-agent";
import { OmpCommandRunner } from "../../src/omp-command-runner.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const OPTIONS = { cwd: "/work", timeoutMs: 1000 };

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

test("passes the command, its arguments, the folder and the timeout to omp", async () => {
  const { sut, omp } = makeSUT();

  await sut.run("git", ["rev-parse", "--show-toplevel"], OPTIONS);

  expect(omp.messages).toEqual(["exec git rev-parse --show-toplevel cwd /work timeout 1000"]);
});

test("gives the output of a command that exited with zero", async () => {
  const { sut, omp } = makeSUT();
  omp.result = { stdout: "/work\n", stderr: "", code: 0, killed: false };

  expect(await sut.run("git", [], OPTIONS)).toEqual({ ok: true, stdout: "/work\n" });
});

test("a command that exited with a code other than zero is not ok", async () => {
  const { sut, omp } = makeSUT();
  omp.result = { stdout: "", stderr: "fatal", code: 128, killed: false };

  expect(await sut.run("git", [], OPTIONS)).toEqual({ ok: false, stdout: "" });
});

test("a command omp killed for running too long is not ok", async () => {
  const { sut, omp } = makeSUT();
  omp.result = { stdout: "", stderr: "", code: 0, killed: true };

  expect(await sut.run("git", [], OPTIONS)).toEqual({ ok: false, stdout: "" });
});

test("a command omp cannot start is not ok", async () => {
  const { sut, omp } = makeSUT();
  omp.failure = Object.assign(new Error("no such file or directory"), { code: "ENOENT" });

  expect(await sut.run("git", [], OPTIONS)).toEqual({ ok: false, stdout: "" });
});

class OmpExecSpy {
  readonly messages: string[] = [];
  result: ExecResult = { stdout: "", stderr: "", code: 0, killed: false };
  failure: Error | undefined;

  exec = async (command: string, args: string[], options?: ExecOptions): Promise<ExecResult> => {
    this.messages.push(`exec ${command} ${args.join(" ")} cwd ${options?.cwd} timeout ${options?.timeout}`);
    if (this.failure) throw this.failure;
    return this.result;
  };
}

function makeSUT() {
  const omp = new OmpExecSpy();
  const sut = new OmpCommandRunner(omp.exec);
  trackForMemoryLeaks(sut, "OmpCommandRunner");
  trackForMemoryLeaks(omp, "OmpExecSpy");
  return { sut, omp };
}
