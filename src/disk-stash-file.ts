import type { FileSystem } from "./file-system.ts";
import type { StashFile } from "./stash-file.ts";

const FOLDER_MODE = 0o700;

export class DiskStashFile implements StashFile {
  constructor(private readonly fileSystem: Pick<FileSystem, "makeFolder">) {}

  prepare(path: string): void {
    this.fileSystem.makeFolder(path.slice(0, path.lastIndexOf("/")), FOLDER_MODE);
  }
}
