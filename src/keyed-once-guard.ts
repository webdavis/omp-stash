import type { OnceGuard } from "./once-guard.ts";

export class KeyedOnceGuard implements OnceGuard {
  private readonly seen = new Set<string>();

  firstTime(key: string): boolean {
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    return true;
  }
}
