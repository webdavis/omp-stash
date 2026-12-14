import type { VimSetting } from "../../src/editor/vim-setting.ts";

export class VimSettingStub implements VimSetting {
  constructor(
    private readonly vim: boolean,
    private readonly start: "insert" | "normal" = "insert",
    private readonly everyYank = false,
  ) {}

  on(): boolean {
    return this.vim;
  }

  startMode(): "insert" | "normal" {
    return this.start;
  }

  yanksToClipboard(): boolean {
    return this.everyYank;
  }
}
