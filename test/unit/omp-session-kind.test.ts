import { expect, test } from "bun:test";
import { OmpSessionKind } from "../../src/omp-session-kind.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT({ kind: "main", hasUI: true });

  expect(omp.messages).toEqual([]);
});

class OmpSpy {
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
  const omp = new OmpSpy(fixture.kind, fixture.hasUI);
  const sut = new OmpSessionKind(omp.context);
  trackForMemoryLeaks(sut, "OmpSessionKind");
  trackForMemoryLeaks(omp, "OmpSpy");
  return { sut, omp };
}
