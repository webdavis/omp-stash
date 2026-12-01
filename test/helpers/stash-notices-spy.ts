import type { StashNotices } from "../../src/stash-notices.ts";
import type { StoreFailure } from "../../src/store-result.ts";

export class StashNoticesSpy implements StashNotices {
  readonly messages: string[] = [];

  nothingStashed(): void {
    this.messages.push("nothingStashed");
  }

  refused(reason: "chip" | "too long"): void {
    this.messages.push(`refused ${reason}`);
  }

  failed(reason: StoreFailure): void {
    this.messages.push(`failed ${reason}`);
  }

  notDeleted(reason: StoreFailure): void {
    this.messages.push(`notDeleted ${reason}`);
  }

  unreadable(reason: StoreFailure): void {
    this.messages.push(`unreadable ${reason}`);
  }

  notRemoved(reason: StoreFailure): void {
    this.messages.push(`notRemoved ${reason}`);
  }
}
