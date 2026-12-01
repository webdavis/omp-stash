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

test("a key bound to omp actions is held by omp and those actions", () => {
  const { sut, omp } = makeSUT();
  omp.conflict = { kind: "keybinding", keybindings: ["app.model.cycleForward", "app.model.select"] };

  expect(sut.holderOf("ctrl+p")).toBe("omp app.model.cycleForward, app.model.select");
});

test("a key another extension binds is held by that extension's path", () => {
  const { sut, omp } = makeSUT();
  omp.conflict = { kind: "extension", extensionPath: "/ext/other/index.ts" };

  expect(sut.holderOf("alt+s")).toBe("/ext/other/index.ts");
});

test("a key has no holder when omp throws while extensions load", () => {
  const { sut, omp } = makeSUT();
  omp.failure = new Error("extensions are loading");

  expect(sut.holderOf("alt+s")).toBeUndefined();
});

class OmpShortcutConflictSpy {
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
  const omp = new OmpShortcutConflictSpy();
  const sut = new OmpKeyConflicts(omp);
  trackForMemoryLeaks(sut, "OmpKeyConflicts");
  trackForMemoryLeaks(omp, "OmpShortcutConflictSpy");
  return { sut, omp };
}
