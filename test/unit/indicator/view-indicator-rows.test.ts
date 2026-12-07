import { expect, test } from "bun:test";
import { ViewIndicatorRows } from "../../../src/indicator/view-indicator-rows.ts";
import type { Draft } from "../../../src/draft/draft.ts";
import type { IndicatorSnapshot } from "../../../src/indicator/indicator.ts";
import { draft } from "../../helpers/drafts.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const STASHED_AT = new Date(0);
const NOW = new Date(STASHED_AT.getTime() + 4 * 60_000);

test("nothing stashed gives no rows", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([]), { view: "list", placement: "above", listSize: 2 }, NOW);

  expect(rows).toEqual([]);
});

test("list shows a header and the newest drafts", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(2, "second", STASHED_AT), draft(1, "first", STASHED_AT)]),
    {
      view: "list",
      placement: "below",
      listSize: 2,
    },
    NOW,
  );

  expect(rows).toEqual([
    { kind: "header", text: "stash 2 · alt+s stash · alt+shift+s pick" },
    { kind: "draft", lead: "1 4m", text: "second" },
    { kind: "draft", lead: "2 4m", text: "first" },
  ]);
});

test("list shows no more drafts than the list size", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(3, "c", STASHED_AT), draft(2, "b", STASHED_AT), draft(1, "a", STASHED_AT)]),
    {
      view: "list",
      placement: "below",
      listSize: 2,
    },
    NOW,
  );

  expect(rows.map(({ kind }) => kind)).toEqual(["header", "draft", "draft"]);
});

test("list size 3 with one draft shows a header and one row", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(1, "a", STASHED_AT)]),
    { view: "list", placement: "below", listSize: 3 },
    NOW,
  );

  expect(rows.map(({ kind }) => kind)).toEqual(["header", "draft"]);
});

test("list shows a draft's first line only", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(1, "first line\nsecond line", STASHED_AT)]),
    {
      view: "list",
      placement: "below",
      listSize: 2,
    },
    NOW,
  );

  expect(rows[1]).toEqual({ kind: "draft", lead: "1 4m", text: "first line" });
});

test("list pads each lead to the widest so the drafts line up", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(2, "second", NOW), draft(1, "first", STASHED_AT)]),
    { view: "list", placement: "below", listSize: 2 },
    NOW,
  );

  expect(rows.slice(1).map(({ lead }) => lead)).toEqual(["1 now", "2 4m "]);
});

test("above the prompt a blank row follows the last row", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(1, "a", STASHED_AT)]),
    { view: "list", placement: "above", listSize: 2 },
    NOW,
  );

  expect(rows.map(({ kind }) => kind)).toEqual(["header", "draft", "blank"]);
});

test("below the prompt there is no blank row", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(1, "a", STASHED_AT)]),
    { view: "list", placement: "below", listSize: 2 },
    NOW,
  );

  expect(rows.map(({ kind }) => kind)).toEqual(["header", "draft"]);
});

test("summary shows the count, the newest age, both keys and the auto-restore state", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(1, "a", STASHED_AT)], { count: 3 }),
    {
      view: "summary",
      placement: "below",
      listSize: 2,
    },
    NOW,
  );

  expect(rows).toEqual([{ kind: "summary", text: "stash: 3 · newest 4m · alt+s stash · alt+shift+s pick · auto off" }]);
});

test("summary shows auto-restore on", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(1, "a", STASHED_AT)], { count: 3, autoRestore: true }),
    {
      view: "summary",
      placement: "below",
      listSize: 2,
    },
    NOW,
  );

  expect(rows).toEqual([{ kind: "summary", text: "stash: 3 · newest 4m · alt+s stash · alt+shift+s pick · auto on" }]);
});

test("preview adds the first words of the newest draft", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(
    snapshotOf([draft(1, "fix the retry loop\nmore", STASHED_AT)], { count: 3 }),
    {
      view: "preview",
      placement: "below",
      listSize: 2,
    },
    NOW,
  );

  expect(rows).toEqual([
    { kind: "preview", text: "stash: 3 · newest 4m: fix the retry loop · alt+s stash · alt+shift+s pick · auto off" },
  ]);
});

test("a preview with no newest draft to read shows the summary", () => {
  const { sut } = makeSUT();

  const rows = sut.rowsFor(snapshotOf([], { count: 3 }), { view: "preview", placement: "below", listSize: 2 }, NOW);

  expect(rows).toEqual([{ kind: "summary", text: "stash: 3 · newest ? · alt+s stash · alt+shift+s pick · auto off" }]);
});

test("a list needs as many drafts as the list size", () => {
  const { sut } = makeSUT();

  expect(sut.draftsNeeded({ view: "list", placement: "above", listSize: 3 })).toBe(3);
});

test("a summary needs one draft", () => {
  const { sut } = makeSUT();

  expect(sut.draftsNeeded({ view: "summary", placement: "above", listSize: 3 })).toBe(1);
});

test("a preview needs one draft", () => {
  const { sut } = makeSUT();

  expect(sut.draftsNeeded({ view: "preview", placement: "above", listSize: 3 })).toBe(1);
});

function snapshotOf(drafts: Draft[], overrides: Partial<IndicatorSnapshot> = {}): IndicatorSnapshot {
  return { drafts, count: drafts.length, autoRestore: false, stashKey: "alt+s", pickKey: "alt+shift+s", ...overrides };
}

function makeSUT() {
  const sut = new ViewIndicatorRows();
  trackForMemoryLeaks(sut, "ViewIndicatorRows");
  return { sut };
}
