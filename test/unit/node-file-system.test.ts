import { expect, test } from "bun:test";
import { NodeFileSystem } from "../../src/node-file-system.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { folders, files } = makeSUT();

  expect(folders.messages).toEqual([]);
  expect(files.messages).toEqual([]);
});

test("makes a folder with its parents, giving every new folder the mode", () => {
  const { sut, folders } = makeSUT();

  sut.makeFolder("/data/omp-stash", 0o700);

  expect(folders.messages).toEqual(["makeFolder /data/omp-stash recursive true mode 448"]);
});

test("creates a file with the mode", () => {
  const { sut, files } = makeSUT();

  sut.createFile("/data/omp-stash/stash.db", 0o600);

  expect(files.messages).toEqual(["createFile /data/omp-stash/stash.db mode 384"]);
});

test("leaves an existing file untouched", () => {
  const { sut, files } = makeSUT();
  files.failure = Object.assign(new Error("file exists"), { code: "EEXIST" });

  expect(() => sut.createFile("/data/omp-stash/stash.db", 0o600)).not.toThrow();
});

test("fails when the file cannot be created for another reason", () => {
  const { sut, files } = makeSUT();
  files.failure = Object.assign(new Error("permission denied"), { code: "EACCES" });

  expect(() => sut.createFile("/data/omp-stash/stash.db", 0o600)).toThrow("permission denied");
});

class FoldersSpy {
  readonly messages: string[] = [];

  makeFolder = (path: string, options: { recursive: true; mode: number }): void => {
    this.messages.push(`makeFolder ${path} recursive ${options.recursive} mode ${options.mode}`);
  };
}

class FilesSpy {
  readonly messages: string[] = [];
  failure: Error | undefined;

  createFile = (path: string, mode: number): void => {
    this.messages.push(`createFile ${path} mode ${mode}`);
    if (this.failure) throw this.failure;
  };
}

function makeSUT() {
  const folders = new FoldersSpy();
  const files = new FilesSpy();
  const sut = new NodeFileSystem(folders.makeFolder, files.createFile);
  trackForMemoryLeaks(sut, "NodeFileSystem");
  trackForMemoryLeaks(folders, "FoldersSpy");
  trackForMemoryLeaks(files, "FilesSpy");
  return { sut, folders, files };
}
