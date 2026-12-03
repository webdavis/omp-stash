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
  private readonly shown = new Set<string>();

  constructor(
    private readonly notifier: Notifier,
    private readonly cap: number,
  ) {}

  nothingStashed(): void {
    this.notifier.info("nothing stashed");
  }

  refused(reason: Refusal): void {
    const text: Record<Refusal, string> = {
      chip: "the prompt holds a pasted chip. ctrl+shift+v pastes plain text",
      "too long": `the prompt is over ${this.cap.toLocaleString("en-US")} characters`,
    };
    this.notifier.warning(`couldn't stash: ${text[reason]}`);
  }

  failed(reason: StoreFailure): void {
    this.warnOnce(`failed ${reason}`, `couldn't stash: ${STASH_FAILURE_TEXT[reason]}`);
  }

  notDeleted(reason: StoreFailure): void {
    this.warnOnce(`notDeleted ${reason}`, `couldn't delete the drafts: ${STASH_FAILURE_TEXT[reason]}`);
  }

  unreadable(reason: StoreFailure): void {
    this.warnOnce(`unreadable ${reason}`, `couldn't read the stash: ${STASH_FAILURE_TEXT[reason]}`);
  }

  notRemoved(reason: StoreFailure): void {
    this.warnOnce(`notRemoved ${reason}`, `restored, but couldn't remove the draft: ${STASH_FAILURE_TEXT[reason]}`);
  }

  private warnOnce(key: string, message: string): void {
    if (this.shown.has(key)) return;
    this.shown.add(key);
    this.notifier.warning(message);
  }
}
