import { closeAfterTest, scratchDatabasePath } from "./scratch.ts";
import { openStack } from "./stack.ts";

export function makeSUT(databasePath = scratchDatabasePath()) {
  const stack = openStack(databasePath);
  closeAfterTest(stack.database);
  return { ...stack, databasePath };
}
