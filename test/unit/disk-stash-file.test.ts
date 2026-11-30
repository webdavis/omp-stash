import { expect, test } from "bun:test";
import { DiskStashFile } from "../../src/disk-stash-file.ts";
import type { FileSystem } from "../../src/file-system.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not touch the file system", () => {
  const { fileSystem } = makeSUT();

  expect(fileSystem.messages).toEqual([]);
});

test("makes the folder with mode 0700", () => {
  const { sut, fileSystem } = makeSUT();

  sut.prepare("/data/omp-stash/stash.db");

  expect(fileSystem.messages).toContain("makeFolder /data/omp-stash 700");
});

test("creates a missing database file with mode 0600", () => {
  const { sut, fileSystem } = makeSUT();

  sut.prepare("/data/omp-stash/stash.db");

  expect(fileSystem.messages).toContain("createFile /data/omp-stash/stash.db 600");
});

test("does not create the file when the folder fails", () => {
  const { sut, fileSystem } = makeSUT({ failingFolder: true });

  expect(() => sut.prepare("/data/omp-stash/stash.db")).toThrow("folder failed");
  expect(fileSystem.messages).toEqual(["makeFolder /data/omp-stash 700"]);
});

class FileSystemSpy implements FileSystem {
  readonly messages: string[] = [];

  constructor(private readonly failingFolder: boolean) {}

  makeFolder(path: string, mode: number): void {
    this.messages.push(`makeFolder ${path} ${mode.toString(8)}`);
    if (this.failingFolder) throw new Error("folder failed");
  }

  createFile(path: string, mode: number): void {
    this.messages.push(`createFile ${path} ${mode.toString(8)}`);
  }
}

function makeSUT({ failingFolder = false }: { failingFolder?: boolean } = {}) {
  const fileSystem = new FileSystemSpy(failingFolder);
  const sut = new DiskStashFile(fileSystem);
  trackForMemoryLeaks(sut, "DiskStashFile");
  trackForMemoryLeaks(fileSystem, "FileSystemSpy");
  return { sut, fileSystem };
}
