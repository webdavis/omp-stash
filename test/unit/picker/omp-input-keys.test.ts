import { expect, test } from "bun:test";
import { ompInputKeys } from "../../../src/picker/omp-input-keys.ts";

test("raw terminal input gives each key's id and the text it prints", () => {
  const keys = keysIn("a\x01\x1b[A");

  expect(keys).toEqual([{ id: "a", printable: "a" }, { id: "ctrl+a" }, { id: "up" }]);
});

test("a key release is no key", () => {
  const keys = keysIn("\x1b[97;1:3u");

  expect(keys).toEqual([]);
});

test("a paste is one key that prints the pasted text on one line", () => {
  const keys = keysIn("\x1b[200~retry\n  loop\x1b[201~");

  expect(keys).toEqual([{ id: "paste", printable: "retry loop" }]);
});

test("a paste that breaks its lines with carriage returns is on one line", () => {
  const keys = keysIn("\x1b[200~one\rtwo\r\nthree\x1b[201~");

  expect(keys).toEqual([{ id: "paste", printable: "one two three" }]);
});

function keysIn(data: string) {
  return ompInputKeys(data);
}
