import type { CommandNotices } from "./command-notices.ts";
import type { CurrentScope } from "../draft/current-scope.ts";
import type { DraftReader } from "../draft/draft-reader.ts";
import type { Settings } from "../settings/settings.ts";
import type { StashPath } from "../stash-file/stash-path.ts";
import type { StoreObserver } from "../stash/store-observer.ts";
import type { Switch } from "../settings/switch.ts";

export class StashCommand {
  constructor(
    private readonly autoRestore: Switch,
    private readonly observer: StoreObserver,
    private readonly settings: Settings,
    private readonly reader: DraftReader,
    private readonly scope: CurrentScope,
    private readonly path: StashPath,
    private readonly notices: CommandNotices,
  ) {}

  async run(rawArgs: string): Promise<void> {
    const args = rawArgs.trim();
    if (args === "auto") {
      this.notices.autoRestore(this.autoRestore.toggle());
      await this.observer.changed();
      return;
    }
    if (args !== "") {
      this.notices.usage();
      return;
    }
    this.notices.summary({
      count: this.reader.count(await this.scope.filter()),
      scope: this.settings.current().scope,
      autoRestore: this.autoRestore.isOn(),
      databasePath: this.path.get(),
    });
  }
}
