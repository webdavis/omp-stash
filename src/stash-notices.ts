import type { StoreFailure } from "./store-result.ts";

export interface StashNotices {
  nothingStashed(): void;
  refused(reason: "chip" | "too long"): void;
  failed(reason: StoreFailure): void;
  notRemoved(reason: StoreFailure): void;
  unreadable(reason: StoreFailure): void;
  notDeleted(reason: StoreFailure): void;
}
