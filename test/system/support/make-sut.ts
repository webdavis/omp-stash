import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";
import { closeAfterTest, scratchDatabasePath } from "./scratch.ts";
import { openStack } from "./stack.ts";

export function makeSUT(databasePath = scratchDatabasePath()) {
  const stack = openStack(databasePath);
  closeAfterTest(stack.database);
  for (const [name, part] of Object.entries(stack)) trackForMemoryLeaks(part, name);
  return { ...stack, databasePath };
}
