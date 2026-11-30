import { closeSync, mkdirSync, openSync } from "node:fs";
import type { FileSystem } from "../../../src/file-system.ts";

export class RealFileSystem implements FileSystem {
  makeFolder(path: string, mode: number): void {
    mkdirSync(path, { recursive: true, mode });
  }

  createFile(path: string, mode: number): void {
    closeSync(openSync(path, "a", mode));
  }
}
