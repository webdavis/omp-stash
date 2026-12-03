import type { FileSystem } from "../../src/stash-file/file-system.ts";

export class FileSystemSpy implements FileSystem {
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
