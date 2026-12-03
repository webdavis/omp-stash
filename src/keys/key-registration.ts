import type { KeyAction } from "./key-action.ts";
import type { KeyBinder } from "./key-binder.ts";
import type { KeyConflicts } from "./key-conflicts.ts";
import type { Settings } from "../settings/settings.ts";
import type { KeyUse, SetupNotices } from "../settings/setup-notices.ts";

export class KeyRegistration {
  constructor(
    private readonly settings: Settings,
    private readonly binder: KeyBinder,
    private readonly conflicts: KeyConflicts,
    private readonly stash: KeyAction,
    private readonly pick: KeyAction,
    private readonly notices: SetupNotices,
  ) {}

  register(): void {
    const { stashKey, pickKey } = this.settings.current();
    this.binder.bind(stashKey, this.stash);
    this.binder.bind(pickKey, this.pick);
  }

  warnOfConflicts(): void {
    const { stashKey, pickKey } = this.settings.current();
    this.warnWhenTaken(stashKey, "stash");
    this.warnWhenTaken(pickKey, "pick");
  }

  private warnWhenTaken(key: string, use: KeyUse): void {
    const holder = this.conflicts.holderOf(key);
    if (holder !== undefined) this.notices.keyTaken(key, holder, use);
  }
}
