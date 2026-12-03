import type { OnceGuard } from "./once-guard.ts";

export class KeyedOnceGuard implements OnceGuard {
  private readonly seen = new Set<string>();

  once(key: string, action: () => void): void {
    if (this.seen.has(key)) return;
    this.seen.add(key);
    action();
  }
}
