import { expect, test } from "bun:test";
import { sheetRoomIn } from "../../../src/picker/sheet-room.ts";

test("a tall terminal has room for ten drafts and the keys", () => {
  const room = sheetRoomIn(24, 5);

  expect(room).toEqual({ drafts: 10, keys: true });
});

test("a shorter terminal shows fewer drafts at a time, so the prompt stays in view", () => {
  const room = sheetRoomIn(18, 5);

  expect(room).toEqual({ drafts: 4, keys: true });
});
