import { expect, test } from "bun:test";
import { searchRowOf } from "../../../src/picker/search-row.ts";

test("the search row shows the filter after a prompt mark, with a caret cell after it", () => {
  const row = searchRowOf("todo", 4);

  expect(row).toEqual([{ t: "> ", s: "accent" }, { t: "todo" }, { t: " ", s: "inverse" }]);
});
