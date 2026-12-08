import { expect, test } from "bun:test";
import { pickerKeyOf, pickerKeyOfPaste } from "../../../src/picker/omp-keys.ts";

test("a key omp hands over gives its id and the text it prints", () => {
  const keys = [pickerKeyOf({ id: "a", text: "a", kind: "press" }), pickerKeyOf({ id: "ctrl+a", kind: "press" })];

  expect(keys).toEqual([{ id: "a", printable: "a" }, { id: "ctrl+a" }]);
});

test("a key release is no key", () => {
  const key = pickerKeyOf({ id: "a", text: "a", kind: "release" });

  expect(key).toBeUndefined();
});

test("a paste is one key that prints the pasted text on one line", () => {
  const key = pickerKeyOfPaste("retry\n  loop");

  expect(key).toMatchObject({ id: "paste", printable: "retry loop" });
});

test("a paste that breaks its lines with carriage returns is on one line", () => {
  const key = pickerKeyOfPaste("one\rtwo\r\nthree");

  expect(key).toMatchObject({ id: "paste", printable: "one two three" });
});

test("a paste keeps its line breaks for the editor", () => {
  const key = pickerKeyOfPaste("retry\n  loop");

  expect(key.pasted).toBe("retry\n  loop");
});

test("a paste gives the editor carriage returns as line breaks", () => {
  const key = pickerKeyOfPaste("one\rtwo\r\nthree");

  expect(key.pasted).toBe("one\ntwo\nthree");
});
