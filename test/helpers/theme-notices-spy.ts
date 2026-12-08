import type { ThemeNotices } from "../../src/theme/theme-notices.ts";

export class ThemeNoticesSpy implements ThemeNotices {
  readonly messages: string[] = [];

  noFile(name: string, path: string): void {
    this.messages.push(`noFile ${name} ${path}`);
  }

  notColour(name: string, slot: string, value: unknown): void {
    this.messages.push(`notColour ${name} ${slot} ${JSON.stringify(value)}`);
  }
}
