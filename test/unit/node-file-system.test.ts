import { expect, test } from "bun:test";
import { NodeFileSystem } from "../../src/node-file-system.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { folders, files } = makeSUT();

  expect(folders.messages).toEqual([]);
  expect(files.messages).toEqual([]);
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
