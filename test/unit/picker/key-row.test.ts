import { expect, test } from "bun:test";
import { keyRowOf } from "../../../src/picker/key-row.ts";

test("the short key row shows the marked hints five spaces apart", () => {
  const row = keyRowOf([
    { key: "↑/↓", does: "move" },
    { key: "enter", does: "insert", compact: true },
    { key: "esc", does: "close", compact: true },
  ]);

  expect(row).toEqual([
    { t: "enter", s: "key" },
    { t: " insert", s: "muted" },
    { t: "     " },
    { t: "esc", s: "key" },
    { t: " close", s: "muted" },
  ]);
});
