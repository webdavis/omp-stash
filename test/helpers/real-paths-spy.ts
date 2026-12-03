import type { RealPaths } from "../../src/place/real-paths.ts";

export class RealPathsSpy implements RealPaths {
  readonly messages: string[] = [];

  constructor(private readonly real: string | ((path: string) => string) | undefined) {}

  realPath(path: string): string {
    this.messages.push(`realPath ${path}`);
    if (this.real === undefined) throw new Error("the real paths were asked");
    return typeof this.real === "function" ? this.real(path) : this.real;
  }
}
