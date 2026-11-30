import type { CommandNotices } from "./command-notices.ts";
import type { SetupNotices } from "./setup-notices.ts";
import type { StashNotices } from "./stash-notices.ts";

export class WarnOnceNotifier {
  constructor(private readonly notices: StashNotices & SetupNotices & CommandNotices) {}

  nothingStashed(): void {
    this.notices.nothingStashed();
  }

  refused(reason: "chip" | "too long"): void {
    this.notices.refused(reason);
  }
}
