import type { DraftEditor, DraftEditors } from "./draft-editor.ts";
import { PlainDraftEditor } from "./plain-draft-editor.ts";
import { VimDraftEditor } from "./vim-draft-editor.ts";
import type { VimEngines } from "./vim-engine.ts";
import type { VimSetting } from "./vim-setting.ts";

export class SettingDraftEditors implements DraftEditors {
  constructor(
    private readonly vim: Pick<VimSetting, "on">,
    private readonly engines: VimEngines,
  ) {}

  open(text: string): DraftEditor {
    return this.vim.on() ? new VimDraftEditor(text, this.engines) : new PlainDraftEditor(text);
  }
}
