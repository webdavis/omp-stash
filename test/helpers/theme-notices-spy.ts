import type { ThemeNotices } from "../../src/theme/theme-notices.ts";

export class ThemeNoticesSpy implements ThemeNotices {
  readonly messages: string[] = [];

  noFile(name: string, path: string): void {
    this.messages.push(`noFile ${name} ${path}`);
  }
}
