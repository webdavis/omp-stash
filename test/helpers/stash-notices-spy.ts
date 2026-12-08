import type { StashNotices } from "../../src/stash/stash-notices.ts";
import type { StoreFailure } from "../../src/draft/store-result.ts";
import type { Refusal } from "../../src/draft/verdict.ts";

export class StashNoticesSpy implements StashNotices {
  readonly messages: string[] = [];

  nothingStashed(): void {
    this.messages.push("nothingStashed");
  }

  nothingToStash(): void {
    this.messages.push("nothingToStash");
  }

  emptyDraft(): void {
    this.messages.push("emptyDraft");
  }

  noEditor(): void {
    this.messages.push("noEditor");
  }

  copied(count: number): void {
    this.messages.push(`copied ${count}`);
  }

  refused(reason: Refusal): void {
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

  draftNotRemovedAsSeen(): void {
    this.messages.push("draftNotRemovedAsSeen");
  }
}
