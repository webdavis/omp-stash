import { expect, test } from "bun:test";
import type { EditorKey } from "../../../src/editor/draft-editor.ts";
import type { VimMode } from "../../../src/editor/vim-engine.ts";
import { VimDraftEditor } from "../../../src/editor/vim-draft-editor.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";
import { VimEngineSpy } from "../../helpers/vim-engine-spy.ts";

const TEXT = "Retry the loop.\nThe retry waits.\nThen retry stops.";

test("/ moves the cursor to the next match as the search is typed, ignoring case, and enter keeps it there", () => {
  const { sut, engine } = makeSUT(TEXT, 0);

  type(sut, "/RET");
  const searching = sut.view();
  sut.press({ id: "enter" });

  expect(searching).toMatchObject({ cursor: 20, search: { forward: true, query: "RET", missed: false } });
  expect(sut.view()).toMatchObject({ cursor: 20 });
  expect(sut.view().search).toBeUndefined();
  expect(engine.messages).toEqual([]);
});

test("? searches backward from the cursor and wraps to the last match", () => {
  const { sut } = makeSUT(TEXT, 20);
  const cursors: number[] = [];

  type(sut, "?retry");
  cursors.push(sut.view().cursor);
  sut.press({ id: "enter" });
  type(sut, "?retry");
  cursors.push(sut.view().cursor);

  expect(cursors).toEqual([0, 38]);
});

test("escape ends a search and puts the cursor back where it started", () => {
  const { sut } = makeSUT(TEXT, 3);

  type(sut, "/then");
  sut.press({ id: "escape" });

  expect(sut.view()).toMatchObject({ cursor: 3 });
  expect(sut.view().search).toBeUndefined();
});

test("backspace takes the last letter off the search and searches again", () => {
  const { sut } = makeSUT(TEXT, 0);

  type(sut, "/thex");
  const missed = sut.view();
  sut.press({ id: "backspace" });

  expect(missed).toMatchObject({ cursor: 0, search: { query: "thex", missed: true } });
  expect(sut.view()).toMatchObject({ cursor: 6, search: { query: "the", missed: false } });
});

test("an emptied search puts the cursor back and misses nothing", () => {
  const { sut } = makeSUT(TEXT, 3);

  type(sut, "/t");
  sut.press({ id: "backspace" });

  expect(sut.view()).toMatchObject({ cursor: 3, search: { query: "", missed: false } });
});

test.each(["visual", "visual-line"] as const)("a search moves the cursor in %s mode too", (mode) => {
  const { sut } = makeSUT(TEXT, 0, { mode });

  type(sut, "/loop");

  expect(sut.view()).toMatchObject({ cursor: 10 });
});

test("a search does not start in insert mode", () => {
  const { sut } = makeSUT(TEXT, 0, { mode: "insert" });

  type(sut, "/");

  expect(sut.view().search).toBeUndefined();
});

test("n repeats the last search its way and N the other way", () => {
  const { sut } = makeSUT(TEXT, 0);
  const cursors: number[] = [];

  type(sut, "/retry");
  sut.press({ id: "enter" });
  for (const character of "nnN") {
    sut.press(keyOf(character));
    cursors.push(sut.view().cursor);
  }

  expect(cursors).toEqual([38, 0, 38]);
});

test("* searches forward for the word under the cursor and # backward, and n repeats it", () => {
  const { sut } = makeSUT(TEXT, 2);
  const cursors: number[] = [];

  for (const character of "*n#") {
    sut.press(keyOf(character));
    cursors.push(sut.view().cursor);
  }

  expect(cursors).toEqual([20, 38, 20]);
});

test("H, M and L go to the first non-blank of the draft's first, middle and last line", () => {
  const { sut } = makeSUT("  one\n  two\n  three\n  four", 0);
  const cursors: number[] = [];

  for (const character of "LMH") {
    sut.press(keyOf(character));
    cursors.push(sut.view().cursor);
  }

  expect(cursors).toEqual([22, 8, 2]);
});

test("m sets a mark, ' goes to the first non-blank of its line and ` to its exact place", () => {
  const { sut, engine } = makeSUT("  one\n  two", 9);
  const cursors: number[] = [];

  type(sut, "ma");
  for (const keys of ["'a", "`a"]) {
    engine.buffer.cursor = 0;
    type(sut, keys);
    cursors.push(sut.view().cursor);
  }

  expect(cursors).toEqual([8, 9]);
  expect(engine.messages).toEqual([]);
});

test.each([
  ["/loop", 4, ["handle escape at 4", "handle v at 4", "handle d at 9"]],
  ["?retry", 22, ["handle escape at 22", "handle v at 21", "handle d at 20"]],
])("an operator before %s selects from the cursor to the match and runs on it", (search, cursor, messages) => {
  const { sut, engine } = makeSUT(TEXT, cursor);
  engine.currentPending = "2d";

  type(sut, search);
  sut.press({ id: "enter" });

  expect(engine.messages).toEqual(messages);
});

test("an operator before n runs up to the next match of the last search", () => {
  const { sut, engine } = makeSUT(TEXT, 0);
  type(sut, "/retry");
  sut.press({ id: "enter" });
  engine.currentPending = "c";

  sut.press(keyOf("n"));

  expect(engine.messages).toEqual(["handle escape at 20", "handle v at 20", "handle c at 37"]);
});

test("cancelling an operator's search cancels the operator", () => {
  const { sut, engine } = makeSUT(TEXT, 4);
  engine.currentPending = "d";

  type(sut, "/loop");
  sut.press({ id: "escape" });

  expect(engine.messages).toEqual(["handle escape at 4"]);
});

test("ctrl+e and ctrl+y ask to scroll the text a row down and up, each as a new request", () => {
  const { sut } = makeSUT(TEXT, 0);
  const scrolls = ["ctrl+e", "ctrl+y"].map((id) => {
    sut.press({ id });
    return sut.view().scroll;
  });

  expect(scrolls).toEqual([
    { seq: 1, by: 1 },
    { seq: 2, by: -1 },
  ]);
});

test("ctrl+f and ctrl+b move ten lines down and up through vim and ask to put the cursor's row at the top and bottom", () => {
  const { sut, engine } = makeSUT(TEXT, 0);
  const scrolls = ["ctrl+f", "ctrl+b"].map((id) => {
    sut.press({ id });
    return sut.view().scroll;
  });

  expect(engine.messages).toEqual([
    "handle 1 at 0",
    "handle 0 at 0",
    "handle j at 0",
    "handle 1 at 0",
    "handle 0 at 0",
    "handle k at 0",
  ]);
  expect(scrolls).toEqual([
    { seq: 1, to: "top" },
    { seq: 2, to: "bottom" },
  ]);
});

test("zz, zt and zb ask to put the cursor's row at the centre, top and bottom", () => {
  const { sut, engine } = makeSUT(TEXT, 0);
  const scrolls = ["zz", "zt", "zb"].map((keys) => {
    type(sut, keys);
    return sut.view().scroll;
  });

  expect(scrolls).toEqual([
    { seq: 1, to: "center" },
    { seq: 2, to: "top" },
    { seq: 3, to: "bottom" },
  ]);
  expect(engine.messages).toEqual([]);
});

function type(sut: VimDraftEditor, text: string): void {
  for (const character of text) sut.press(keyOf(character));
}

function keyOf(character: string): EditorKey {
  return {
    id: character === character.toLowerCase() ? character : `shift+${character.toLowerCase()}`,
    printable: character,
  };
}

function makeSUT(text: string, cursor: number, { mode = "normal" }: { mode?: VimMode } = {}) {
  const engine = new VimEngineSpy(mode);
  const sut = new VimDraftEditor(text, engine.engines);
  engine.buffer.cursor = cursor;
  trackForMemoryLeaks(sut, "VimDraftEditor");
  trackForMemoryLeaks(engine, "VimEngineSpy");
  return { sut, engine };
}
