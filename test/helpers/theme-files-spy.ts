import type { ThemeFiles } from "../../src/theme/theme-files.ts";

export type ThemeFile = { text: string; modified: number };

export class ThemeFilesSpy implements ThemeFiles {
  readonly reads: string[] = [];

  constructor(public files: Record<string, ThemeFile>) {}

  modified(path: string): number | undefined {
    return this.files[path]?.modified;
  }

  text(path: string): string | undefined {
    this.reads.push(path);
    return this.files[path]?.text;
  }
}
