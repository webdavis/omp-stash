import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { StashNotices } from "./stash-notices.ts";
import type { StoreFailure } from "./store-result.ts";

type NoticeContext = { ui: Pick<ExtensionUIContext, "notify"> };

const STASH_FAILURE_TEXT: Record<StoreFailure, string> = {
  locked: "the database is locked",
  "read-only": "the database is read only",
  rejected: "the database rejected the draft",
  unavailable: "the database is unavailable",
};

export class OmpStashNotices implements StashNotices {
  constructor(private readonly context: () => NoticeContext) {}

  nothingStashed(): void {
    this.context().ui.notify("omp-stash: nothing stashed", "info");
  }

  refused(reason: "chip" | "too long"): void {
    const text =
      reason === "chip"
        ? "the prompt holds a pasted chip. ctrl+shift+v pastes plain text"
        : "the prompt is over 1,000,000 characters";
    this.context().ui.notify(`omp-stash: couldn't stash: ${text}`, "warning");
  }

  failed(reason: StoreFailure): void {
    this.context().ui.notify(`omp-stash: couldn't stash: ${STASH_FAILURE_TEXT[reason]}`, "warning");
  }

  notRemoved(reason: StoreFailure): void {
    this.context().ui.notify(
      `omp-stash: restored, but couldn't remove the draft: the database is ${reason.replace("-", " ")}`,
      "warning",
    );
  }
}
