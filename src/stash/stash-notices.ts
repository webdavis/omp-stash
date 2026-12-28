import type { StoreFailure } from "../draft/store-result.ts";
import type { Refusal } from "../draft/verdict.ts";

export interface StashNotices {
  nothingStashed(): void;
  nothingToStash(): void;
  emptyDraft(): void;
  noEditor(): void;
  copied(count: number): void;
  refused(reason: Refusal): void;
  failed(reason: StoreFailure): void;
  notRemoved(reason: StoreFailure): void;
  unreadable(reason: StoreFailure): void;
  notDeleted(reason: StoreFailure): void;
  draftNotRemovedAsSeen(): void;
}
