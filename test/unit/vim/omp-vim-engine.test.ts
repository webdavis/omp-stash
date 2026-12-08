import { expect, test } from "bun:test";
import type { VimBuffer } from "../../../src/editor/vim-engine.ts";
import { OmpVimEngine } from "../../../src/vim/omp-vim-engine.ts";
import { ClipboardSpy } from "../../helpers/clipboard-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("dw deletes the word under the cursor and u brings it back", () => {
  const { sut, buffer } = makeSUT("retry the loop", 0);

  keys(sut, "dw");
  const deleted = { ...buffer };
  keys(sut, "u");

  expect(deleted).toEqual({ text: "the loop", cursor: 0 });
  expect(buffer).toEqual({ text: "retry the loop", cursor: 0 });
});

test("v selects from where it starts to the cursor, and d deletes the selection", () => {
  const { sut, buffer } = makeSUT("retry the loop", 0);

  keys(sut, "vll");
  const selected = { mode: sut.mode(), selection: sut.selection() };
  keys(sut, "d");

  expect(selected).toEqual({ mode: "visual", selection: { from: 0, to: 3 } });
  expect(sut.selection()).toBeUndefined();
  expect(buffer.text).toBe("ry the loop");
});

test("text typed in insert mode is one change that u undoes", () => {
  const { sut, buffer } = makeSUT("retry", 5, "insert");

  typeIn(sut, buffer, "!?");
  sut.handle({ id: "escape" });
  keys(sut, "u");

  expect(buffer).toEqual({ text: "retry", cursor: 4 });
});

test(". types the last insert's text again", () => {
  const { sut, buffer } = makeSUT("ab", 0);

  keys(sut, "i");
  typeIn(sut, buffer, "xy");
  sut.handle({ id: "escape" });
  keys(sut, ".");

  expect(buffer).toEqual({ text: "xxyyab", cursor: 2 });
});

test("R overwrites the text in replace mode, and u undoes the overwrites as one change", () => {
  const { sut, buffer } = makeSUT("retry", 0);

  keys(sut, "R");
  const mode = sut.mode();
  keys(sut, "ab");
  const overwritten = buffer.text;
  sut.handle({ id: "escape" });
  keys(sut, "u");

  expect(mode).toBe("replace");
  expect(overwritten).toBe("abtry");
  expect(buffer).toEqual({ text: "retry", cursor: 0 });
});

test("backspace in replace mode puts back what the last overwrite replaced", () => {
  const { sut, buffer } = makeSUT("retry", 0);

  keys(sut, "Rab");
  sut.handle({ id: "backspace" });

  expect(buffer).toEqual({ text: "aetry", cursor: 1 });
});

test("a cursor move while typing starts a fresh insert, and . repeats only that one", () => {
  const { sut, buffer } = makeSUT("abc", 3, "insert");

  typeIn(sut, buffer, "xy");
  const before = { ...buffer };
  buffer.cursor -= 1;
  sut.typed(before);
  typeIn(sut, buffer, "z");
  sut.handle({ id: "escape" });
  keys(sut, ".");

  expect(buffer).toEqual({ text: "abcxzzy", cursor: 4 });
});

test("when a key's text enters insert mode part-way, the rest of the text is typed", () => {
  const { sut, buffer } = makeSUT("ab", 0);

  sut.handle({ id: "i", printable: "ihi" });

  expect(buffer).toEqual({ text: "hiab", cursor: 2 });
  expect(sut.mode()).toBe("insert");
});

test("a count shows as pending until its command is complete", () => {
  const { sut } = makeSUT("retry the loop", 0);

  keys(sut, "2d");

  expect(sut.pending()).toBe("2d");
});

test("a count repeats a command", () => {
  const x = makeSUT("retry the loop", 0);
  const dw = makeSUT("one two three four", 0);

  keys(x.sut, "3x");
  keys(dw.sut, "2dw");

  expect(x.buffer).toEqual({ text: "ry the loop", cursor: 0 });
  expect(dw.buffer).toEqual({ text: "three four", cursor: 0 });
});

test("x on a line's last character deletes it and steps the cursor back", () => {
  const { sut, buffer } = makeSUT("retry", 4);

  keys(sut, "x");
  const once = { ...buffer };
  keys(sut, "x");

  expect(once).toEqual({ text: "retr", cursor: 3 });
  expect(buffer).toEqual({ text: "ret", cursor: 2 });
});

test("p puts a yank after the cursor and P before it, resting on its last character", () => {
  const after = makeSUT("one two", 0);
  const before = makeSUT("one two", 4);

  keys(after.sut, "yw$p");
  keys(before.sut, "ywP");

  expect(after.buffer).toEqual({ text: "one twoone ", cursor: 10 });
  expect(before.buffer).toEqual({ text: "one twotwo", cursor: 6 });
});

test('"a yanks into register a and "ap puts it back after other yanks', () => {
  const { sut, buffer } = makeSUT("one\ntwo", 0);

  keys(sut, '"ayyjyy"ap');

  expect(buffer).toEqual({ text: "one\ntwo\none", cursor: 8 });
});

test("J joins the next line with one space and rests on the seam", () => {
  const { sut, buffer } = makeSUT("one\n  two", 0);

  keys(sut, "J");

  expect(buffer).toEqual({ text: "one two", cursor: 3 });
});

test(">> shifts the line right and rests on its first non-blank", () => {
  const { sut, buffer } = makeSUT("one\ntwo", 0);

  keys(sut, ">>");

  expect(buffer).toEqual({ text: "  one\ntwo", cursor: 2 });
});

test("~ toggles the case under the cursor and moves on", () => {
  const { sut, buffer } = makeSUT("retry", 0);

  keys(sut, "~~");

  expect(buffer).toEqual({ text: "REtry", cursor: 2 });
});

test("o and O open a line below and above to type into", () => {
  const below = makeSUT("one\ntwo", 1);
  const above = makeSUT("one\ntwo", 5);

  keys(below.sut, "o");
  typeIn(below.sut, below.buffer, "foo");
  below.sut.handle({ id: "escape" });
  keys(above.sut, "O");
  typeIn(above.sut, above.buffer, "foo");
  above.sut.handle({ id: "escape" });

  expect(below.buffer).toEqual({ text: "one\nfoo\ntwo", cursor: 6 });
  expect(above.buffer).toEqual({ text: "one\nfoo\ntwo", cursor: 6 });
});

test("ciw changes the word under the cursor", () => {
  const { sut, buffer } = makeSUT("one two", 5);

  keys(sut, "ciw");
  typeIn(sut, buffer, "loop");
  sut.handle({ id: "escape" });

  expect(buffer).toEqual({ text: "one loop", cursor: 7 });
});

test(". repeats the last change made in normal mode", () => {
  const { sut, buffer } = makeSUT("one two three", 0);

  keys(sut, "dw.");

  expect(buffer).toEqual({ text: "three", cursor: 0 });
});

test("u puts the cursor where the change began, and ctrl+r makes the change again", () => {
  const { sut, buffer } = makeSUT("one two", 4);

  keys(sut, "dwu");
  const undone = { ...buffer };
  sut.handle({ id: "ctrl+r" });

  expect(undone).toEqual({ text: "one two", cursor: 4 });
  expect(buffer).toEqual({ text: "one ", cursor: 3 });
});

test('"+yy and "*yw copy what they yank to the system clipboard, a whole line with its line break', () => {
  const { sut, clipboard } = makeSUT("retry the loop", 0);

  keys(sut, '"+yy"*yw');

  expect(clipboard.copies).toEqual(["retry the loop\n", "retry "]);
});

test('"+dw copies what it deletes to the system clipboard', () => {
  const { sut, clipboard, buffer } = makeSUT("retry the loop", 0);

  keys(sut, '"+dw');

  expect(clipboard.copies).toEqual(["retry "]);
  expect(buffer.text).toBe("the loop");
});

test("a yank or delete into another register leaves the system clipboard alone", () => {
  const { sut, clipboard } = makeSUT("retry the loop", 0);

  keys(sut, 'yy"ayw"_ywdw');

  expect(clipboard.copies).toEqual([]);
});

test("with omp's vim yanks copying to the clipboard, every yank copies but a delete does not", () => {
  const { sut, clipboard } = makeSUT("retry the loop", 0, "normal", { everyYank: true });

  keys(sut, 'yy"aywdw');

  expect(clipboard.copies).toEqual(["retry the loop\n", "retry "]);
});

test('"+p and "*p put the text the system clipboard held when editing began', async () => {
  const { sut, buffer } = makeSUT("ab", 0, "normal", { clipboardText: "xy" });
  await Bun.sleep(0);

  keys(sut, '"+p"*P');

  expect(buffer.text).toBe("axxyyb");
});

test('naming "+ reads the system clipboard again, so a later p puts what it holds now', async () => {
  const { sut, buffer, clipboard } = makeSUT("ab", 0, "normal", { clipboardText: "xy" });
  await Bun.sleep(0);
  clipboard.text = "line\n";

  keys(sut, '"+');
  await Bun.sleep(0);
  keys(sut, "p");

  expect(buffer.text).toBe("ab\nline");
});

test('"+p puts the last "+y while the system clipboard has no text', async () => {
  const { sut, buffer } = makeSUT("ab", 0, "normal");

  keys(sut, '"+yl"+');
  await Bun.sleep(0);
  keys(sut, "p");

  expect(buffer.text).toBe("aab");
});

test('a "+y made before the clipboard is read wins over the read', async () => {
  const { sut, buffer } = makeSUT("ab", 0, "normal", { clipboardText: "xy" });

  keys(sut, '"+yl');
  await Bun.sleep(0);
  keys(sut, '"+p');

  expect(buffer.text).toBe("aab");
});

function keys(sut: OmpVimEngine, typed: string): void {
  for (const character of typed) sut.handle({ id: character, printable: character });
}

function typeIn(sut: OmpVimEngine, buffer: VimBuffer, typed: string): void {
  for (const character of typed) {
    const before = { ...buffer };
    buffer.text = buffer.text.slice(0, buffer.cursor) + character + buffer.text.slice(buffer.cursor);
    buffer.cursor += character.length;
    sut.typed(before);
  }
}

function makeSUT(
  text: string,
  cursor: number,
  startMode: "insert" | "normal" = "normal",
  { everyYank = false, clipboardText = "" } = {},
) {
  const buffer: VimBuffer = { text, cursor };
  const clipboard = new ClipboardSpy(clipboardText);
  const sut = new OmpVimEngine(
    buffer,
    () => startMode,
    clipboard,
    () => everyYank,
  );
  trackForMemoryLeaks(sut, "OmpVimEngine");
  trackForMemoryLeaks(clipboard, "ClipboardSpy");
  return { sut, buffer, clipboard };
}
