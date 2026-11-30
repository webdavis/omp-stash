import { expect, test } from "bun:test";
import { ViewIndicatorRows } from "../../src/view-indicator-rows.ts";
import type { Age } from "../../src/age.ts";
import type { ContextLabel } from "../../src/context-label.ts";
import type { Draft } from "../../src/draft.ts";
import type { IndicatorSnapshot } from "../../src/indicator.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not ask its collaborators", () => {
  expect(() => makeSUT({ asked: false })).not.toThrow();
});

test("nothing stashed gives no rows", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([]), { view: "list", placement: "above", listSize: 2 });

  expect(rows).toEqual([]);
});

test("list shows a header and the newest drafts", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([draft(2, "second"), draft(1, "first")]), {
    view: "list",
    placement: "below",
    listSize: 2,
  });

  expect(rows).toEqual([
    { kind: "header", text: "stash 2 · alt+s stash · alt+shift+s pick" },
    { kind: "draft", text: "1 4m second" },
    { kind: "draft", text: "2 4m first" },
  ]);
});

test("list shows no more drafts than the list size", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([draft(3, "c"), draft(2, "b"), draft(1, "a")]), {
    view: "list",
    placement: "below",
    listSize: 2,
  });

  expect(rows.map(({ kind }) => kind)).toEqual(["header", "draft", "draft"]);
});

test("list size 3 with one draft shows a header and one row", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([draft(1, "a")]), { view: "list", placement: "below", listSize: 3 });

  expect(rows.map(({ kind }) => kind)).toEqual(["header", "draft"]);
});

test("list shows a draft's first line only", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([draft(1, "first line\nsecond line")]), {
    view: "list",
    placement: "below",
    listSize: 2,
  });

  expect(rows[1]).toEqual({ kind: "draft", text: "1 4m first line" });
});

test("above the prompt a blank row follows the last row", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([draft(1, "a")]), { view: "list", placement: "above", listSize: 2 });

  expect(rows.map(({ kind }) => kind)).toEqual(["header", "draft", "blank"]);
});

test("below the prompt there is no blank row", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([draft(1, "a")]), { view: "list", placement: "below", listSize: 2 });

  expect(rows.map(({ kind }) => kind)).toEqual(["header", "draft"]);
});

test("summary shows the count, the newest age, both keys and the auto-restore state", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([draft(1, "a")], { count: 3 }), {
    view: "summary",
    placement: "below",
    listSize: 2,
  });

  expect(rows).toEqual([{ kind: "summary", text: "stash: 3 · newest 4m · alt+s stash · alt+shift+s pick · auto off" }]);
});

test("summary shows auto-restore on", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([draft(1, "a")], { count: 3, autoRestore: true }), {
    view: "summary",
    placement: "below",
    listSize: 2,
  });

  expect(rows).toEqual([{ kind: "summary", text: "stash: 3 · newest 4m · alt+s stash · alt+shift+s pick · auto on" }]);
});

test("preview adds the first words of the newest draft", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([draft(1, "fix the retry loop\nmore")], { count: 3 }), {
    view: "preview",
    placement: "below",
    listSize: 2,
  });

  expect(rows).toEqual([
    { kind: "preview", text: "stash: 3 · newest 4m: fix the retry loop · alt+s stash · alt+shift+s pick · auto off" },
  ]);
});

class AgeStub implements Age {
  constructor(private readonly allowed: boolean) {}

  since(): string {
    if (!this.allowed) throw new Error("the age was asked");
    return "4m";
  }
}

class ContextLabelStub implements ContextLabel {
  constructor(private readonly allowed: boolean) {}

  of(): string {
    if (!this.allowed) throw new Error("the context label was asked");
    return "context";
  }
}

function draft(id: number, text: string): Draft {
  return { id, text, stashedAt: new Date(0), origin: {} };
}

function snapshotOf(drafts: Draft[], overrides: Partial<IndicatorSnapshot> = {}): IndicatorSnapshot {
  return { drafts, count: drafts.length, autoRestore: false, stashKey: "alt+s", pickKey: "alt+shift+s", ...overrides };
}

function makeSUT({ asked = true }: { asked?: boolean } = {}) {
  const age = new AgeStub(asked);
  const context = new ContextLabelStub(asked);
  const sut = new ViewIndicatorRows(age, context);
  trackForMemoryLeaks(sut, "ViewIndicatorRows");
  trackForMemoryLeaks(age, "AgeStub");
  trackForMemoryLeaks(context, "ContextLabelStub");
  return { sut, age, context };
}
