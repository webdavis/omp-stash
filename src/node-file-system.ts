import type { FileSystem } from "./file-system.ts";

const FILE_EXISTS = "EEXIST";

export class NodeFileSystem implements FileSystem {
  constructor(
    private readonly folder: (path: string, options: { recursive: true; mode: number }) => unknown,
    private readonly file: (path: string, mode: number) => void,
  ) {}

  makeFolder(path: string, mode: number): void {
    this.folder(path, { recursive: true, mode });
  }

  createFile(path: string, mode: number): void {
    try {
      this.file(path, mode);
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === FILE_EXISTS)) throw error;
    }
  }
}
