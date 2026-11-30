import type { FileSystem } from "./file-system.ts";

export class NodeFileSystem implements FileSystem {
  constructor(
    private readonly folder: (path: string, options: { recursive: true; mode: number }) => unknown,
    private readonly file: (path: string, mode: number) => void,
  ) {}

  makeFolder(path: string, mode: number): void {
    this.folder(path, { recursive: true, mode });
  }

  createFile(path: string, mode: number): void {
    this.file(path, mode);
  }
}
