import { expect, test } from "bun:test";
import { lineEdited, lineTyped } from "../../../src/picker/line-edit.ts";

test("typed text goes in at the cursor, and the cursor moves past it", () => {
  const line = { text: "grep", cursor: 2 };

  const typed = lineTyped(line, "ab");

  expect(typed).toEqual({ text: "grabep", cursor: 4 });
});

test("left moves the cursor before the whole character on its left", () => {
  const line = { text: "a👍🏽b", cursor: 5 };

  const moved = lineEdited(line, { to: "left" });

  expect(moved.cursor).toBe(1);
});

test("right moves the cursor past the whole character under it", () => {
  const line = { text: "a👍🏽b", cursor: 1 };

  const moved = lineEdited(line, { to: "right" });

  expect(moved.cursor).toBe(5);
});

test("start moves the cursor to the start of the line", () => {
  const line = { text: "grep", cursor: 2 };

  const moved = lineEdited(line, { to: "start" });

  expect(moved.cursor).toBe(0);
});

test("end moves the cursor to the end of the line", () => {
  const line = { text: "grep", cursor: 2 };

  const moved = lineEdited(line, { to: "end" });

  expect(moved.cursor).toBe(4);
});

test("word-left moves the cursor to the start of the word before it", () => {
  const line = { text: "ls -la | grep", cursor: 9 };

  const moved = lineEdited(line, { to: "word-left" });

  expect(moved.cursor).toBe(7);
});

test("word-right moves the cursor to the end of the word after it", () => {
  const line = { text: "ls -la | grep", cursor: 2 };

  const moved = lineEdited(line, { to: "word-right" });

  expect(moved.cursor).toBe(6);
});

test("a cut back removes the text from where the move would go up to the cursor", () => {
  const line = { text: "ls -la | grep", cursor: 6 };

  const cut = lineEdited(line, { to: "word-left", cut: true });

  expect(cut).toEqual({ text: "ls  | grep", cursor: 3 });
});

test("a cut forward removes the text from the cursor up to where the move would go", () => {
  const line = { text: "ls -la | grep", cursor: 6 };

  const cut = lineEdited(line, { to: "end", cut: true });

  expect(cut).toEqual({ text: "ls -la", cursor: 6 });
});

test("typing that joins two characters into one leaves the cursor after the joined character", () => {
  const line = lineTyped({ text: "🇸", cursor: 0 }, "🇺");

  expect(line).toEqual({ text: "🇺🇸", cursor: 4 });
});

test("a cut that joins two characters into one leaves the cursor after the joined character", () => {
  const line = { text: "🇺x🇸", cursor: 3 };

  const cut = lineEdited(line, { to: "left", cut: true });

  expect(cut).toEqual({ text: "🇺🇸", cursor: 4 });
});
