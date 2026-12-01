import type { StashNotices } from "./stash-notices.ts";
import type { StoreFailure } from "./store-result.ts";

export class WarnOnceStashNotices implements StashNotices {
  private readonly told = new Set<string>();

  constructor(private readonly notices: StashNotices) {}

  nothingStashed(): void {
    this.notices.nothingStashed();
  }

  refused(reason: "chip" | "too long"): void {
    this.notices.refused(reason);
  }

  failed(reason: StoreFailure): void {
    this.once(`failed ${reason}`, () => this.notices.failed(reason));
  }

  notDeleted(reason: StoreFailure): void {
    this.once(`notDeleted ${reason}`, () => this.notices.notDeleted(reason));
  }

  unreadable(reason: StoreFailure): void {
    this.once(`unreadable ${reason}`, () => this.notices.unreadable(reason));
  }

  notRemoved(reason: StoreFailure): void {
    this.once(`notRemoved ${reason}`, () => this.notices.notRemoved(reason));
  }

  private once(key: string, tell: () => void): void {
    if (this.told.has(key)) return;
    this.told.add(key);
    tell();
  }
}
