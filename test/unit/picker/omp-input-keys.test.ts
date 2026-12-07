import { expect, test } from "bun:test";
import { ompInputKeys } from "../../../src/picker/omp-input-keys.ts";

test("raw terminal input gives each key's id and the text it prints", () => {
  const keys = ompInputKeys("a\x01\x1b[A");

  expect(keys).toEqual([{ id: "a", printable: "a" }, { id: "ctrl+a" }, { id: "up" }]);
});

test("a key release is no key", () => {
  const keys = ompInputKeys("\x1b[97;1:3u");

  expect(keys).toEqual([]);
});
