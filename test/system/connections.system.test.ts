import { existsSync, unlinkSync } from "node:fs";
import { expect, test } from "bun:test";
import type { ScopeFilter } from "../../src/scope.ts";
import { closeAfterTest, scratchDatabasePath } from "./support/scratch.ts";
import { openStack } from "./support/stack.ts";

const EVERYTHING: ScopeFilter = { kind: "all" };

function openClosingAfterTest(databasePath: string) {
  const stack = openStack(databasePath);
  closeAfterTest(stack.database);
  return stack;
}

test("a draft added on one connection is listed by a second", () => {
  const databasePath = scratchDatabasePath();
  const first = openClosingAfterTest(databasePath);
  const second = openClosingAfterTest(databasePath);

  first.store.add({ text: "shared", origin: {} });

  expect(second.store.list(EVERYTHING).map((draft) => draft.text)).toEqual(["shared"]);
});
