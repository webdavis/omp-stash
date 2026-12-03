import type { ExtensionUIContext } from "@oh-my-pi/pi-coding-agent";
import type { Notifier } from "./notifier.ts";

type NotifierContext = { ui: Pick<ExtensionUIContext, "notify"> };

const PREFIX = "omp-stash: ";

export class OmpNotifier implements Notifier {
  constructor(private readonly context: () => NotifierContext) {}

  info(text: string): void {
    this.context().ui.notify(PREFIX + text, "info");
  }

  warning(text: string): void {
    this.context().ui.notify(PREFIX + text, "warning");
  }
}
