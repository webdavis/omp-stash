import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";

type NotifierContext = { ui: Pick<ExtensionUIContext, "notify"> };

export class OmpNotifier {
  constructor(private readonly context: () => NotifierContext) {}

  nothingStashed(): void {
    this.context().ui.notify("omp-stash: nothing stashed", "info");
  }
}
