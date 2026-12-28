import { isBlank } from "../draft/blank-text.ts";
import type { DraftRestore } from "./draft-restore.ts";
import type { KeyAction } from "../keys/key-action.ts";
import type { Prompt } from "./prompt.ts";
import type { PromptStash } from "./prompt-stash.ts";
import type { StashNotices } from "./stash-notices.ts";

export class StashKeyAction implements KeyAction {
  constructor(
    private readonly prompt: Prompt,
    private readonly stash: PromptStash,
    private readonly drafts: Pick<DraftRestore, "newestIntoBlankPrompt">,
    private readonly notices: Pick<StashNotices, "nothingStashed">,
  ) {}

  async run(): Promise<void> {
    if (isBlank(this.prompt.text())) await this.restore();
    else if ((await this.stash.put()) === "stashed") this.prompt.replace("");
  }

  private async restore(): Promise<void> {
    if ((await this.drafts.newestIntoBlankPrompt()) === "nothing stashed") this.notices.nothingStashed();
  }
}
