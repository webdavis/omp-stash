import { expect, test } from "bun:test";
import { NO_HISTORY, pushed, redone, undone } from "../../../src/vim/undo-history.ts";

test("undo gives back the state before the last change, with the cursor where that change began", () => {
  const history = pushed(NO_HISTORY, { text: "retry", cursor: 2 });

  const step = undone(history, { text: "rery", cursor: 3 });

  expect(step?.snapshot).toEqual({ text: "retry", cursor: 2 });
  expect(step?.history).toEqual({ undo: [], redo: [{ text: "rery", cursor: 2 }] });
});

test("redo gives back what undo took, and undo can take it again", () => {
  const history = pushed(NO_HISTORY, { text: "retry", cursor: 2 });
  const undo = undone(history, { text: "rery", cursor: 3 })!;

  const redo = redone(undo.history, undo.snapshot);

  expect(redo?.snapshot).toEqual({ text: "rery", cursor: 2 });
  expect(redo?.history).toEqual({ undo: [{ text: "retry", cursor: 2 }], redo: [] });
});

test("a new change forgets what undo took", () => {
  const history = pushed(NO_HISTORY, { text: "a", cursor: 0 });
  const undo = undone(history, { text: "ab", cursor: 1 })!;

  const changed = pushed(undo.history, { text: "a", cursor: 0 });

  expect(changed.redo).toEqual([]);
});

test("undo and redo with nothing to step to give nothing", () => {
  expect(undone(NO_HISTORY, { text: "a", cursor: 0 })).toBeUndefined();
  expect(redone(NO_HISTORY, { text: "a", cursor: 0 })).toBeUndefined();
});

test("the history keeps the 200 latest undo steps", () => {
  let history = NO_HISTORY;
  for (let n = 0; n < 201; n++) history = pushed(history, { text: String(n), cursor: 0 });

  expect(history.undo).toHaveLength(200);
  expect(history.undo[0]).toEqual({ text: "1", cursor: 0 });
});
