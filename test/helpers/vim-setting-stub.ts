import type { VimSetting } from "../../src/editor/vim-setting.ts";

export class VimSettingStub implements VimSetting {
  constructor(
    private readonly vim: boolean,
    private readonly start: "insert" | "normal" = "insert",
  ) {}

  on(): boolean {
    return this.vim;
  }

  startMode(): "insert" | "normal" {
    return this.start;
  }
}
