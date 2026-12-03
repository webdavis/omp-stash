import { expect, test } from "bun:test";
import { folderNameOf } from "../../../src/stash/folder-name.ts";

test("a folder's name is the last part of its path", () => {
  expect(folderNameOf("/work/app")).toBe("app");
});
