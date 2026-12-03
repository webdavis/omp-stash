import type { Scope } from "../stash/scope.ts";

export interface CommandNotices {
  autoRestore(on: boolean): void;
  summary(summary: { count: number; scope: Scope; autoRestore: boolean; databasePath: string }): void;
  usage(): void;
}
