import { expect, test } from "bun:test";
import { segmentOf, sessionMoved, sessionStarted, sessionTyped } from "../../../src/vim/insert-session.ts";

test("an insert records the text typed since it started", () => {
  const started = sessionStarted({ text: "ab", cursor: 1 }, false, false);
  const typed = sessionTyped(started, { text: "ab", cursor: 1 }, { text: "axb", cursor: 2 });

  const segment = segmentOf(sessionTyped(typed, { text: "axb", cursor: 2 }, { text: "axyb", cursor: 3 }), "axyb");

  expect(segment).toEqual({ record: { deleteBefore: 0, deleteAfter: 0, text: "xy" }, afterArrow: false });
});

test("an insert records what it deleted before and after where it started", () => {
  const started = sessionStarted({ text: "abcd", cursor: 2 }, false, false);
  const back = sessionTyped(started, { text: "abcd", cursor: 2 }, { text: "acd", cursor: 1 });

  const segment = segmentOf(sessionTyped(back, { text: "acd", cursor: 1 }, { text: "ad", cursor: 1 }), "ad");

  expect(segment?.record).toEqual({ deleteBefore: 1, deleteAfter: 1, text: "" });
});

test("an insert that typed nothing after the cursor moved records nothing", () => {
  const moved = sessionMoved(sessionStarted({ text: "ab", cursor: 2 }, false, true), { text: "ab", cursor: 1 });

  expect(moved).toMatchObject({ arrowed: true, cursor: 1, undoTaken: false });
  expect(segmentOf(moved, "ab")).toBeUndefined();
});

test("text typed after the cursor moved is recorded as a fresh insert", () => {
  const moved = sessionMoved(sessionStarted({ text: "ab", cursor: 2 }, false, false), { text: "ab", cursor: 1 });

  const segment = segmentOf(sessionTyped(moved, { text: "ab", cursor: 1 }, { text: "azb", cursor: 2 }), "azb");

  expect(segment).toEqual({ record: { deleteBefore: 0, deleteAfter: 0, text: "z" }, afterArrow: true });
});

test("text typed inside the text from before the insert is recorded from where the insert started", () => {
  const started = sessionStarted({ text: "abc", cursor: 3 }, false, false);

  const segment = segmentOf(sessionTyped(started, { text: "abc", cursor: 3 }, { text: "aXbc", cursor: 2 }), "aXbc");

  expect(segment?.record).toEqual({ deleteBefore: 2, deleteAfter: 0, text: "Xbc" });
});

test("a replace session records its overwrites, and a typed line break as one of them", () => {
  const started = {
    ...sessionStarted({ text: "ab", cursor: 0 }, true, false),
    overwrites: [{ line: 0, col: 0, removed: "a", text: "x" }],
  };

  const segment = segmentOf(sessionTyped(started, { text: "xb", cursor: 1 }, { text: "x\nb", cursor: 2 }), "x\nb");

  expect(segment?.record).toEqual({ deleteBefore: 0, deleteAfter: 0, text: "x\n" });
});
