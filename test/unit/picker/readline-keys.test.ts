import { expect, test } from "bun:test";
import { readlineEditFor } from "../../../src/picker/readline-keys.ts";

test("backspace cuts the character before the cursor", () => {
  const edits = ["backspace"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "left", cut: true }]);
});

test("left and ctrl+b move the cursor left", () => {
  const edits = ["left", "ctrl+b"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "left" }, { to: "left" }]);
});

test("right and ctrl+f move the cursor right", () => {
  const edits = ["right", "ctrl+f"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "right" }, { to: "right" }]);
});

test("alt+left, ctrl+left and alt+b move the cursor a word left", () => {
  const edits = ["alt+left", "ctrl+left", "alt+b"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "word-left" }, { to: "word-left" }, { to: "word-left" }]);
});

test("alt+right, ctrl+right and alt+f move the cursor a word right", () => {
  const edits = ["alt+right", "ctrl+right", "alt+f"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "word-right" }, { to: "word-right" }, { to: "word-right" }]);
});

test("home and ctrl+a move the cursor to the start", () => {
  const edits = ["home", "ctrl+a"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "start" }, { to: "start" }]);
});

test("end and ctrl+e move the cursor to the end", () => {
  const edits = ["end", "ctrl+e"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "end" }, { to: "end" }]);
});

test("delete and ctrl+d cut the character at the cursor", () => {
  const edits = ["delete", "ctrl+d"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([
    { to: "right", cut: true },
    { to: "right", cut: true },
  ]);
});

test("ctrl+w, alt+backspace and ctrl+backspace cut the word before the cursor", () => {
  const edits = ["ctrl+w", "alt+backspace", "ctrl+backspace"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([
    { to: "word-left", cut: true },
    { to: "word-left", cut: true },
    { to: "word-left", cut: true },
  ]);
});

test("alt+d, alt+delete and ctrl+delete cut the word after the cursor", () => {
  const edits = ["alt+d", "alt+delete", "ctrl+delete"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([
    { to: "word-right", cut: true },
    { to: "word-right", cut: true },
    { to: "word-right", cut: true },
  ]);
});

test("ctrl+u cuts from the start to the cursor", () => {
  const edits = ["ctrl+u"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "start", cut: true }]);
});

test("ctrl+k cuts from the cursor to the end", () => {
  const edits = ["ctrl+k"].map((key) => readlineEditFor(key));

  expect(edits).toEqual([{ to: "end", cut: true }]);
});
