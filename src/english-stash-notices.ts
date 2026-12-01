import type { Notifier } from "./notifier.ts";
import type { StashNotices } from "./stash-notices.ts";
import type { StoreFailure } from "./store-result.ts";
import type { Refusal } from "./verdict.ts";

const STASH_FAILURE_TEXT: Record<StoreFailure, string> = {
  locked: "the database is locked",
  "read-only": "the database is read only",
  rejected: "the database rejected the draft",
  unavailable: "the database is unavailable",
};

export class EnglishStashNotices implements StashNotices {
  constructor(private readonly notifier: Notifier) {}

  nothingStashed(): void {
    this.notifier.info("nothing stashed");
  }

  refused(reason: Refusal): void {
    const text =
      reason === "chip"
        ? "the prompt holds a pasted chip. ctrl+shift+v pastes plain text"
        : "the prompt is over 1,000,000 characters";
    this.notifier.warning(`couldn't stash: ${text}`);
  }

  failed(reason: StoreFailure): void {
    this.notifier.warning(`couldn't stash: ${STASH_FAILURE_TEXT[reason]}`);
  }

  notDeleted(reason: StoreFailure): void {
    this.notifier.warning(`couldn't delete the drafts: ${STASH_FAILURE_TEXT[reason]}`);
  }

  unreadable(reason: StoreFailure): void {
    this.notifier.warning(`couldn't read the stash: ${STASH_FAILURE_TEXT[reason]}`);
  }

  notRemoved(reason: StoreFailure): void {
    this.notifier.warning(`restored, but couldn't remove the draft: ${STASH_FAILURE_TEXT[reason]}`);
  }
}
