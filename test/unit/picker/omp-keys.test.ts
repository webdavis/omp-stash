import { expect, test } from "bun:test";
import { pickerKeyOf } from "../../../src/picker/omp-keys.ts";

test("a key omp hands over gives its id and the text it prints", () => {
  const keys = [pickerKeyOf({ id: "a", text: "a", kind: "press" }), pickerKeyOf({ id: "ctrl+a", kind: "press" })];

  expect(keys).toEqual([{ id: "a", printable: "a" }, { id: "ctrl+a" }]);
});
