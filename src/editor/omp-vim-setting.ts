import type { Settings } from "@oh-my-pi/pi-coding-agent/config/settings";
import { cfgTuiVimMode, cfgTuiVimStartMode, cfgTuiVimYankToClipboard } from "@oh-my-pi/pi-coding-agent/modes/settings";
import type { VimSetting } from "./vim-setting.ts";

export class OmpVimSetting implements VimSetting {
  constructor(private readonly settings: Settings) {}

  on(): boolean {
    return cfgTuiVimMode.get(this.settings);
  }

  startMode(): "insert" | "normal" {
    return cfgTuiVimStartMode.get(this.settings);
  }

  yanksToClipboard(): boolean {
    return cfgTuiVimYankToClipboard.get(this.settings);
  }
}
