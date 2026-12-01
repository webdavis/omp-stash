import type { OnceGuard } from "./once-guard.ts";
import type { StashNotices } from "./stash-notices.ts";
import type { StoreFailure } from "./store-result.ts";
import type { Refusal } from "./verdict.ts";

export class WarnOnceStashNotices implements StashNotices {
  constructor(
    private readonly notices: StashNotices,
    private readonly guard: OnceGuard,
  ) {}

  nothingStashed(): void {
    this.notices.nothingStashed();
  }

  refused(reason: Refusal): void {
    this.notices.refused(reason);
  }

  failed(reason: StoreFailure): void {
    this.guard.once(`failed ${reason}`, () => this.notices.failed(reason));
  }

  notDeleted(reason: StoreFailure): void {
    this.guard.once(`notDeleted ${reason}`, () => this.notices.notDeleted(reason));
  }

  unreadable(reason: StoreFailure): void {
    this.guard.once(`unreadable ${reason}`, () => this.notices.unreadable(reason));
  }

  notRemoved(reason: StoreFailure): void {
    this.guard.once(`notRemoved ${reason}`, () => this.notices.notRemoved(reason));
  }
}
