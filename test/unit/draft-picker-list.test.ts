import { expect, test } from "bun:test";
import type { ContextLabel } from "../../src/context-label.ts";
import { BufferedPendingDeletes } from "../../src/buffered-pending-deletes.ts";
import { DraftPickerList } from "../../src/draft-picker-list.ts";
import type { DraftRanker } from "../../src/draft-ranker.ts";
import type { Draft, Origin } from "../../src/draft.ts";
import type { Place, Scope } from "../../src/scope.ts";
import { AgeStub } from "../helpers/age-stub.ts";
import { DraftReaderStub } from "../helpers/draft-reader-stub.ts";
import { ScopeFiltersSpy } from "../helpers/scope-filters-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const PLACE: Place = { path: "/work/a", projectKey: "/work" };
const NEWER: Draft = { id: 2, text: "fix the retry loop", origin: { path: "/work/a" } };
const OLDER: Draft = { id: 1, text: "write the readme", origin: { path: "/work/a" } };
const ELSEWHERE: Draft = { id: 3, text: "plan the release", origin: { path: "/work/b" } };

test("constructing it does not message its collaborators", () => {
  const { reader, filters } = makeSUT();

  expect(reader.messages).toEqual([]);
  expect(filters.messages).toEqual([]);
});

test("it starts with the scope's drafts, newest first", () => {
  const { sut, reader } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  const { rows } = sut.snapshot();

  expect(rows.map((row) => row.text)).toEqual(["fix the retry loop", "write the readme"]);
  expect(reader.filters).toEqual([{ kind: "project", key: "path /work/a" }]);
});

test("each row carries its text, age and context", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER] } });

  const { rows } = sut.snapshot();

  expect(rows.map(({ text, age, context }) => ({ text, age, context }))).toEqual([
    { text: "fix the retry loop", age: "4m", context: "in /work/a" },
  ]);
});

test("the selection starts on the first row", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  const { rows } = sut.snapshot();

  expect(rows.map((row) => row.selected)).toEqual([true, false]);
});

test("moving down selects the next row", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.move(1);

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([false, true]);
});

test("moving up selects the previous row", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.move(1);
  sut.move(-1);

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([true, false]);
});

test("the selection stops at the last row", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.move(1);
  sut.move(1);

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([false, true]);
});

test("the selection stops at the first row", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.move(-1);

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([true, false]);
});

test("typing narrows the rows by rank", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.type("retry");

  const { query, rows } = sut.snapshot();
  expect(query).toBe("retry");
  expect(rows.map((row) => row.text)).toEqual(["fix the retry loop"]);
});

test("backspace widens the rows again", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.type("zz");
  sut.backspace();
  sut.backspace();

  const { query, rows } = sut.snapshot();
  expect(query).toBe("");
  expect(rows.map((row) => row.text)).toEqual(["fix the retry loop", "write the readme"]);
});

test("the selection returns to the first row when the query changes", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.move(1);
  sut.type("e");

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([true, false]);
});

test("the selection returns to the first row when backspace shortens the query", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.type("e");
  sut.move(1);
  sut.backspace();

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([true, false]);
});

test("cycling the scope from path reloads the project's rows", () => {
  const { sut } = makeSUT({
    byScopeKey: {
      "path /work/a": [NEWER],
      "project /work/a": [NEWER, OLDER],
      "all /work/a": [NEWER, OLDER, ELSEWHERE],
    },
  });

  sut.cycleScope();

  const { scope, rows } = sut.snapshot();
  expect(scope).toBe("project");
  expect(rows).toHaveLength(2);
});

test("cycling the scope from project reloads every draft", () => {
  const { sut } = makeSUT({
    scope: "project",
    byScopeKey: {
      "path /work/a": [NEWER],
      "project /work/a": [NEWER, OLDER],
      "all /work/a": [NEWER, OLDER, ELSEWHERE],
    },
  });

  sut.cycleScope();

  const { scope, rows } = sut.snapshot();
  expect(scope).toBe("all");
  expect(rows).toHaveLength(3);
});

test("cycling the scope from all goes back to path", () => {
  const { sut } = makeSUT({
    scope: "all",
    byScopeKey: {
      "path /work/a": [NEWER],
      "project /work/a": [NEWER, OLDER],
      "all /work/a": [NEWER, OLDER, ELSEWHERE],
    },
  });

  sut.cycleScope();

  const { scope, rows } = sut.snapshot();
  expect(scope).toBe("path");
  expect(rows).toHaveLength(1);
});

test("the selection returns to the first row when the scope changes", () => {
  const { sut } = makeSUT({
    byScopeKey: {
      "path /work/a": [NEWER],
      "project /work/a": [NEWER, OLDER],
      "all /work/a": [NEWER, OLDER, ELSEWHERE],
    },
  });

  sut.cycleScope();
  sut.move(1);
  sut.cycleScope();

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([true, false, false]);
});

test("pending deletes are hidden", () => {
  const { sut, deletes } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  deletes.delete(NEWER);

  expect(sut.snapshot().rows.map((row) => row.text)).toEqual(["write the readme"]);
});

test("an empty scope reports nothing stashed", () => {
  const { sut } = makeSUT({ byScopeKey: {} });

  const { rows, empty } = sut.snapshot();

  expect(rows).toEqual([]);
  expect(empty).toBe("nothing stashed");
});

test("a query with no match reports no match", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.type("zzz");

  const { rows, empty } = sut.snapshot();
  expect(rows).toEqual([]);
  expect(empty).toBe("no match");
});

test("it reads each scope from the store once", () => {
  const { sut, reader } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.snapshot();
  sut.type("e");
  sut.snapshot();

  expect(reader.messages).toEqual(["list project undefined"]);
});

test("the selected draft is the one on the selected row", () => {
  const { sut } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.move(1);

  expect(sut.selected()).toEqual(OLDER);
});

test("no draft is selected when no row is shown", () => {
  const { sut } = makeSUT({ byScopeKey: {} });

  expect(sut.selected()).toBeUndefined();
});

test("the selection falls back to the last row when pending deletes hide the selected one", () => {
  const { sut, deletes } = makeSUT({ byScopeKey: { "path /work/a": [NEWER, OLDER] } });

  sut.move(1);
  deletes.delete(OLDER);

  expect(sut.snapshot().rows.map((row) => row.selected)).toEqual([true]);
  expect(sut.selected()).toEqual(NEWER);
});

class DraftRankerStub implements DraftRanker {
  rank(drafts: Draft[], query: string): Draft[] {
    return drafts.filter((draft) => draft.text.includes(query));
  }
}

class ContextLabelStub implements ContextLabel {
  of(origin: Origin): string {
    return `in ${origin.path}`;
  }
}

function makeSUT({ scope = "path" as Scope, byScopeKey = {} as Record<string, Draft[]> } = {}) {
  const reader = new DraftReaderStub((filter) => (filter.kind === "project" ? (byScopeKey[filter.key] ?? []) : []));
  const ranker = new DraftRankerStub();
  const filters = new ScopeFiltersSpy();
  const deletes = new BufferedPendingDeletes();
  const age = new AgeStub("4m");
  const labels = new ContextLabelStub();
  const sut = new DraftPickerList(reader, ranker, filters, deletes, age, labels, PLACE, scope);
  trackForMemoryLeaks(sut, "DraftPickerList");
  trackForMemoryLeaks(reader, "DraftReaderStub");
  trackForMemoryLeaks(ranker, "DraftRankerStub");
  trackForMemoryLeaks(filters, "ScopeFiltersSpy");
  trackForMemoryLeaks(deletes, "BufferedPendingDeletes");
  trackForMemoryLeaks(age, "AgeStub");
  trackForMemoryLeaks(labels, "ContextLabelStub");
  return { sut, reader, filters, deletes };
}
