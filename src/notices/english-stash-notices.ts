import type { Notifier } from "./notifier.ts";
import type { OnceGuard } from "./once-guard.ts";
import type { StashNotices } from "../stash/stash-notices.ts";
import type { StoreFailure } from "../draft/store-result.ts";
import type { Refusal } from "../draft/verdict.ts";

const STASH_FAILURE_TEXT: Record<StoreFailure, string> = {
  locked: "the database is locked",
  "read-only": "the database is read only",
  rejected: "the database rejected the draft",
  unavailable: "the database is unavailable",
};

export class EnglishStashNotices implements StashNotices {
  constructor(
    private readonly notifier: Notifier,
    private readonly cap: number,
    private readonly guard: OnceGuard,
  ) {}

  nothingStashed(): void {
    this.notifier.info("nothing stashed");
  }

  nothingToStash(): void {
    this.notifier.info("nothing to stash");
  }

  emptyDraft(): void {
    this.notifier.info("an empty draft is not saved");
  }

  noEditor(): void {
    this.notifier.warning("no editor is set. Set $VISUAL or $EDITOR");
  }

  copied(count: number): void {
    this.notifier.info(`copied ${count} ${count === 1 ? "draft" : "drafts"}`);
  }

  draftNotRemovedAsSeen(): void {
    this.notifier.info("the draft changed or was removed in the stash since you saw it");
  }

  refused(reason: Refusal): void {
    const text: Record<Refusal, string> = {
      chip: "the prompt holds a pasted chip. ctrl+shift+v pastes plain text",
      "too long": `the prompt is over ${this.cap.toLocaleString("en-US")} characters`,
    };
    this.notifier.warning(`couldn't stash: ${text[reason]}`);
  }

  failed(reason: StoreFailure): void {
    this.guard.once(`failed ${reason}`, () => this.notifier.warning(`couldn't stash: ${STASH_FAILURE_TEXT[reason]}`));
  }

  notDeleted(reason: StoreFailure): void {
    this.guard.once(`notDeleted ${reason}`, () =>
      this.notifier.warning(`couldn't delete the drafts: ${STASH_FAILURE_TEXT[reason]}`),
    );
  }

  unreadable(reason: StoreFailure): void {
    this.guard.once(`unreadable ${reason}`, () =>
      this.notifier.warning(`couldn't read the stash: ${STASH_FAILURE_TEXT[reason]}`),
    );
  }

  notRemoved(reason: StoreFailure): void {
    this.guard.once(`notRemoved ${reason}`, () =>
      this.notifier.warning(`restored, but couldn't remove the draft: ${STASH_FAILURE_TEXT[reason]}`),
    );
  }
}
