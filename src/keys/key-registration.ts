import type { KeyAction } from "./key-action.ts";
import type { KeyBinder } from "./key-binder.ts";
import type { KeyConflicts } from "./key-conflicts.ts";
import type { Settings } from "../settings/settings.ts";
import type { KeyUse, SetupNotices } from "../settings/setup-notices.ts";

export type GlobalKeyActions = { stash: KeyAction; pick: KeyAction; stashCopy: KeyAction; swap: KeyAction };

type GlobalKey = {
  setting: "stashKey" | "pickKey" | "stashCopyKey" | "swapKey";
  action: keyof GlobalKeyActions;
  use: KeyUse;
};

const GLOBAL_KEYS: GlobalKey[] = [
  { setting: "stashKey", action: "stash", use: "stash" },
  { setting: "pickKey", action: "pick", use: "pick" },
  { setting: "stashCopyKey", action: "stashCopy", use: "stash a copy" },
  { setting: "swapKey", action: "swap", use: "swap" },
];

export class KeyRegistration {
  constructor(
    private readonly settings: Settings,
    private readonly binder: KeyBinder,
    private readonly conflicts: KeyConflicts,
    private readonly actions: GlobalKeyActions,
    private readonly notices: SetupNotices,
  ) {}

  register(): void {
    const settings = this.settings.current();
    for (const { setting, action } of GLOBAL_KEYS) this.binder.bind(settings[setting], this.actions[action]);
  }

  warnOfConflicts(): void {
    const settings = this.settings.current();
    for (const { setting, use } of GLOBAL_KEYS) this.warnWhenTaken(settings[setting], use);
  }

  private warnWhenTaken(key: string, use: KeyUse): void {
    const holder = this.conflicts.holderOf(key);
    if (holder !== undefined) this.notices.keyTaken(key, holder, use);
  }
}
