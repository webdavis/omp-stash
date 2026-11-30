import { expect, test } from "bun:test";
import type { ShortcutConflict } from "@oh-my-pi/pi-coding-agent";
import { OmpKeyConflicts } from "../../src/omp-key-conflicts.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

test("a free key has no holder", () => {
  const { sut, omp } = makeSUT();

  expect(sut.holderOf("alt+s")).toBeUndefined();
  expect(omp.messages).toEqual(["getShortcutConflict alt+s"]);
});

test("a key omp reserves is held by omp", () => {
  const { sut, omp } = makeSUT();
  omp.conflict = { kind: "reserved" };

  expect(sut.holderOf("ctrl+c")).toBe("omp");
});

class OmpSpy {
  readonly messages: string[] = [];
  conflict: ShortcutConflict | undefined;
  failure: Error | undefined;

  getShortcutConflict = (key: string): ShortcutConflict | undefined => {
    this.messages.push(`getShortcutConflict ${key}`);
    if (this.failure) throw this.failure;
    return this.conflict;
  };
}

function makeSUT() {
  const omp = new OmpSpy();
  const sut = new OmpKeyConflicts(omp);
  trackForMemoryLeaks(sut, "OmpKeyConflicts");
  trackForMemoryLeaks(omp, "OmpSpy");
  return { sut, omp };
}
