import { expect, test } from "bun:test";
import { OmpSessionKind } from "../../src/omp-session-kind.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT({ kind: "main", hasUI: true });

  expect(omp.messages).toEqual([]);
});

test("a main agent with a screen is interactive", () => {
  const { sut } = makeSUT({ kind: "main", hasUI: true });

  expect(sut.isInteractiveMain()).toBe(true);
});

test("a subagent is not interactive", () => {
  const { sut } = makeSUT({ kind: "sub", hasUI: true });

  expect(sut.isInteractiveMain()).toBe(false);
});

test("a session without a screen is not interactive", () => {
  const { sut } = makeSUT({ kind: "main", hasUI: false });

  expect(sut.isInteractiveMain()).toBe(false);
});

class OmpAgentSpy {
  readonly messages: string[] = [];

  constructor(
    private readonly kind: "main" | "sub",
    private readonly hasUI: boolean,
  ) {}

  context = () => {
    this.messages.push("context");
    return { agent: { kind: this.kind }, hasUI: this.hasUI };
  };
}

function makeSUT(fixture: { kind: "main" | "sub"; hasUI: boolean }) {
  const omp = new OmpAgentSpy(fixture.kind, fixture.hasUI);
  const sut = new OmpSessionKind(omp.context);
  trackForMemoryLeaks(sut, "OmpSessionKind");
  trackForMemoryLeaks(omp, "OmpAgentSpy");
  return { sut, omp };
}
