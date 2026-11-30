import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";

type NotifierContext = { ui: Pick<ExtensionUIContext, "notify"> };

export class OmpNotifier {
  constructor(private readonly context: () => NotifierContext) {}

  nothingStashed(): void {
    this.context().ui.notify("omp-stash: nothing stashed", "info");
  }

  refused(_reason: "chip" | "too long"): void {
    this.context().ui.notify(
      "omp-stash: couldn't stash: the prompt holds a pasted chip. ctrl+shift+v pastes plain text",
      "warning",
    );
  }
}
