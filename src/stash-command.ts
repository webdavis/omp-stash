import type { CommandNotices } from "./command-notices.ts";
import type { CurrentScope } from "./current-scope.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { Settings } from "./settings.ts";
import type { StashPath } from "./stash-path.ts";
import type { Switch } from "./switch.ts";

export class StashCommand {
  constructor(
    private readonly autoRestore: Switch,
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
