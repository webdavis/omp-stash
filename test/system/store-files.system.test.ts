import { statSync } from "node:fs";
import { dirname } from "node:path";
import { expect, test } from "bun:test";
import { makeSUT } from "./support/make-sut.ts";

const PERMISSION_BITS = 0o777;

function modeOf(path: string): number {
  return statSync(path).mode & PERMISSION_BITS;
}

test("a new database, its folder and its journal files have private modes", () => {
  const { writer, databasePath } = makeSUT();

  writer.add({ text: "kept private", origin: {} });

  expect(modeOf(dirname(databasePath))).toBe(0o700);
  expect(modeOf(databasePath)).toBe(0o600);
  expect(modeOf(`${databasePath}-wal`)).toBe(0o600);
  expect(modeOf(`${databasePath}-shm`)).toBe(0o600);
});
