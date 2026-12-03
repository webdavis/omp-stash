import type { StashFile } from "../../src/stash-file/stash-file.ts";

export class StashFileSpy implements StashFile {
  constructor(private readonly log: string[]) {}

  prepare(path: string): void {
    this.log.push(`prepare ${path}`);
  }
}
