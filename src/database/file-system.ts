export interface FileSystem {
  makeFolder(path: string, mode: number): void;
  createFile(path: string, mode: number): void;
}
