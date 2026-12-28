import { readFileSync, statSync } from "node:fs";
import type { ThemeFiles } from "./theme-files.ts";

export class NodeThemeFiles implements ThemeFiles {
  modified(path: string): number | undefined {
    return statSync(path, { throwIfNoEntry: false })?.mtimeMs;
  }

  text(path: string): string | undefined {
    try {
      return readFileSync(path, "utf8");
    } catch {
      return undefined;
    }
  }
}
