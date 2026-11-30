import { expect, test } from "bun:test";
import type { CommandRunner } from "../../src/command-runner.ts";
import { GitProjectDetector } from "../../src/git-project-detector.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const ROOT = "/work/omp-stash";
const TIMEOUT_MS = 1000;
const TOPLEVEL = "rev-parse --show-toplevel";
const BRANCH = "symbolic-ref --short -q HEAD";
const COMMON = "rev-parse --path-format=absolute --git-common-dir";
const REMOTE = "config --get remote.origin.url";

type Answers = Record<string, { ok: boolean; stdout: string }>;

function said(stdout: string) {
  return { ok: true, stdout };
}

function failed(stdout = "") {
  return { ok: false, stdout };
}

test("constructing it does not message its collaborators", () => {
  const { runner } = makeSUT();

  expect(runner.messages).toEqual([]);
});

test("a folder in a repository gives its root and name", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: said(`${ROOT}\n`) });

  const project = await sut.detect(`${ROOT}/src`);

  expect(project).toEqual({ root: ROOT, name: "omp-stash" });
});

test("a branch is part of the project", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: said(ROOT), [BRANCH]: said("feat/stash\n") });

  const project = await sut.detect(ROOT);

  expect(project).toEqual({ root: ROOT, name: "omp-stash", branch: "feat/stash" });
});

test("an empty branch answer gives no branch", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: said(ROOT), [BRANCH]: said("\n") });

  const project = await sut.detect(ROOT);

  expect(project).toEqual({ root: ROOT, name: "omp-stash" });
});

test("a detached head gives no branch", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: said(ROOT), [BRANCH]: failed("stale") });

  const project = await sut.detect(ROOT);

  expect(project).toEqual({ root: ROOT, name: "omp-stash" });
});

test("the repository identity is part of the project", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: said(ROOT), [COMMON]: said(`${ROOT}/.git\n`) });

  const project = await sut.detect(ROOT);

  expect(project).toEqual({ root: ROOT, name: "omp-stash", repo: `${ROOT}/.git` });
});

test("a worktree shares its repository identity with the main checkout", async () => {
  const common = said(`${ROOT}/.git`);
  const main = makeSUT({ [TOPLEVEL]: said(ROOT), [COMMON]: common });
  const worktree = makeSUT({ [TOPLEVEL]: said("/work/omp-stash.feat"), [COMMON]: common });

  const mainProject = await main.sut.detect(ROOT);
  const worktreeProject = await worktree.sut.detect("/work/omp-stash.feat");

  expect(worktreeProject?.repo).toBe(mainProject?.repo);
});

test("the origin is part of the project", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: said(ROOT), [REMOTE]: said("https://github.com/webdavis/omp-stash.git\n") });

  const project = await sut.detect(ROOT);

  expect(project).toEqual({ root: ROOT, name: "omp-stash", remote: "https://github.com/webdavis/omp-stash.git" });
});

test("a repository without an origin gives no remote", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: said(ROOT), [REMOTE]: failed("stale") });

  const project = await sut.detect(ROOT);

  expect(project).toEqual({ root: ROOT, name: "omp-stash" });
});

test("a remote loses its password", async () => {
  const { sut } = makeSUT({
    [TOPLEVEL]: said(ROOT),
    [REMOTE]: said("https://user:secret@github.com/webdavis/omp-stash.git\n"),
  });

  const project = await sut.detect(ROOT);

  expect(project?.remote).toBe("https://user@github.com/webdavis/omp-stash.git");
});

test("an ssh remote stays whole", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: said(ROOT), [REMOTE]: said("ssh://git@github.com/webdavis/omp-stash.git\n") });

  const project = await sut.detect(ROOT);

  expect(project?.remote).toBe("ssh://git@github.com/webdavis/omp-stash.git");
});

test("an scp-style remote stays whole", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: said(ROOT), [REMOTE]: said("git@github.com:webdavis/omp-stash.git\n") });

  const project = await sut.detect(ROOT);

  expect(project?.remote).toBe("git@github.com:webdavis/omp-stash.git");
});

test("a failed top-folder call gives no project", async () => {
  const { sut } = makeSUT({ [TOPLEVEL]: failed("/stale") });

  const project = await sut.detect(ROOT);

  expect(project).toBeUndefined();
});

test("each git call carries the timeout and runs in the folder", async () => {
  const { sut, runner } = makeSUT({ [TOPLEVEL]: said(ROOT) });

  await sut.detect(`${ROOT}/src`);

  expect(runner.messages).toEqual([
    `git ${TOPLEVEL} in ${ROOT}/src within ${TIMEOUT_MS}`,
    `git ${BRANCH} in ${ROOT}/src within ${TIMEOUT_MS}`,
    `git ${COMMON} in ${ROOT}/src within ${TIMEOUT_MS}`,
    `git ${REMOTE} in ${ROOT}/src within ${TIMEOUT_MS}`,
  ]);
});

test("it starts every git call before any answers", async () => {
  const { sut, runner } = makeSUT({ [TOPLEVEL]: failed() });

  const pending = sut.detect(ROOT);

  expect(runner.messages).toHaveLength(4);
  await pending;
});

class CommandRunnerSpy implements CommandRunner {
  readonly messages: string[] = [];

  constructor(private readonly answers: Answers) {}

  async run(command: string, args: string[], options: { cwd: string; timeoutMs: number }) {
    this.messages.push(`${command} ${args.join(" ")} in ${options.cwd} within ${options.timeoutMs}`);
    return this.answers[args.join(" ")] ?? failed();
  }
}

function makeSUT(answers: Answers = {}) {
  const runner = new CommandRunnerSpy(answers);
  const sut = new GitProjectDetector(runner, TIMEOUT_MS);
  trackForMemoryLeaks(sut, "GitProjectDetector");
  trackForMemoryLeaks(runner, "CommandRunnerSpy");
  return { sut, runner };
}
