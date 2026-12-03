import type { CommandNotices } from "../../src/command/command-notices.ts";
import type { Scope } from "../../src/stash/scope.ts";

export class CommandNoticesSpy implements CommandNotices {
  readonly messages: string[] = [];

  autoRestore(on: boolean): void {
    this.messages.push(`autoRestore ${on}`);
  }

  summary(summary: { count: number; scope: Scope; autoRestore: boolean; databasePath: string }): void {
    this.messages.push(`summary ${JSON.stringify(summary)}`);
  }

  usage(): void {
    this.messages.push("usage");
  }
}
