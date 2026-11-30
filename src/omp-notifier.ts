import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { StoreFailure } from "./store-result.ts";

type NotifierContext = { ui: Pick<ExtensionUIContext, "notify"> };

export class OmpNotifier {
  constructor(private readonly context: () => NotifierContext) {}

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

  failed(_reason: StoreFailure): void {
    this.context().ui.notify("omp-stash: couldn't stash: the database is locked", "warning");
  }
}
