import type { Notifier } from "./notifier.ts";
import type { OnceGuard } from "./once-guard.ts";
import type { ThemeNotices } from "../theme/theme-notices.ts";

export class EnglishThemeNotices implements ThemeNotices {
  constructor(
    private readonly notifier: Notifier,
    private readonly guard: OnceGuard,
  ) {}

  noFile(name: string, path: string): void {
    this.guard.once(`noFile ${name}`, () => this.notifier.warning(`theme ${name} has no file ${path}, using plum`));
  }

  notTheme(name: string, path: string): void {
    this.guard.once(`notTheme ${name}`, () =>
      this.notifier.warning(`theme ${name}: ${path} holds no "colors" object, using plum`),
    );
  }

  notColour(name: string, slot: string, value: unknown): void {
    this.guard.once(`notColour ${name} ${slot}`, () =>
      this.notifier.warning(`theme ${name}: ${slot} ${JSON.stringify(value)} is not a colour`),
    );
  }
}
