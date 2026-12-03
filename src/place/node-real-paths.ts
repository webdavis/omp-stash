import type { RealPaths } from "./real-paths.ts";

export class NodeRealPaths implements RealPaths {
  constructor(private readonly realpath: (path: string) => string) {}

  realPath(path: string): string {
    return this.realpath(path);
  }
}
