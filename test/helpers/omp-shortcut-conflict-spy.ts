import type { ShortcutConflict } from "@oh-my-pi/pi-coding-agent";

export class OmpShortcutConflictSpy {
  readonly messages: string[] = [];
  conflict: ShortcutConflict | undefined;
  failure: Error | undefined;

  getShortcutConflict = (key: string): ShortcutConflict | undefined => {
    this.messages.push(`getShortcutConflict ${key}`);
    if (this.failure) throw this.failure;
    return this.conflict;
  };
}
