import { expect, test } from "bun:test";
import { InteractiveMainGate } from "../../../src/session/interactive-main-gate.ts";
import { SessionKindStub } from "../../helpers/session-kind-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("guarding an action does not run it", () => {
  const { sut, runs } = makeSUT(true);

  sut.guard(async (text: string) => {
    runs.push(text);
  });

  expect(runs).toEqual([]);
});

test("the interactive main session runs the action with its arguments", async () => {
  const { sut, runs } = makeSUT(true);
  const guarded = sut.guard(async (text: string, count: number) => {
    runs.push(`${text} ${count}`);
  });

  await guarded("draft", 2);

  expect(runs).toEqual(["draft 2"]);
});

test("any other session skips the action", async () => {
  const { sut, runs } = makeSUT(false);
  const guarded = sut.guard(async (text: string) => {
    runs.push(text);
  });

  await guarded("draft");

  expect(runs).toEqual([]);
});

test("the guarded action waits for the action to finish", async () => {
  const { sut, runs } = makeSUT(true);
  const guarded = sut.guard(async () => {
    await Bun.sleep(1);
    runs.push("finished");
  });

  await guarded();

  expect(runs).toEqual(["finished"]);
});

function makeSUT(interactiveMain: boolean) {
  const session = new SessionKindStub(interactiveMain);
  const sut = new InteractiveMainGate(session);
  const runs: string[] = [];
  trackForMemoryLeaks(sut, "InteractiveMainGate");
  trackForMemoryLeaks(session, "SessionKindStub");
  return { sut, runs };
}
