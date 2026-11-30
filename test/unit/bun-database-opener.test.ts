import { expect, test } from "bun:test";
import { BunDatabaseOpener } from "../../src/bun-database-opener.ts";
import type { StashFile } from "../../src/stash-file.ts";
import type { StashPath } from "../../src/stash-path.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const UNOPENABLE_PATH = "/nonexistent-omp-stash-folder/stash.db";

test("constructing it does not prepare the file", () => {
  const { file } = makeSUT();

  expect(file.messages).toEqual([]);
});

test("prepares the file before it opens it", () => {
  const { sut, file } = makeSUT();

  expect(() => sut.open()).toThrow();
  expect(file.messages).toEqual([`prepare ${UNOPENABLE_PATH}`]);
});

test("opens the path it was given", () => {
  const { sut } = makeSUT();

  const attempt = () => sut.open();

  expect(attempt).toThrow(expect.objectContaining({ code: "SQLITE_CANTOPEN" }));
});

class StashPathStub implements StashPath {
  constructor(private readonly path: string) {}

  get(): string {
    return this.path;
  }
}

class StashFileSpy implements StashFile {
  readonly messages: string[] = [];

  prepare(path: string): void {
    this.messages.push(`prepare ${path}`);
  }
}

function makeSUT() {
  const path = new StashPathStub(UNOPENABLE_PATH);
  const file = new StashFileSpy();
  const sut = new BunDatabaseOpener(path, file);
  trackForMemoryLeaks(sut, "BunDatabaseOpener");
  trackForMemoryLeaks(path, "StashPathStub");
  trackForMemoryLeaks(file, "StashFileSpy");
  return { sut, path, file };
}
