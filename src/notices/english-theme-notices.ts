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
}
