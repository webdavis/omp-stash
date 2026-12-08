import { isBlank } from "../draft/blank-text.ts";
import type { KeyAction } from "../keys/key-action.ts";
import type { Prompt } from "./prompt.ts";
import type { PromptStash } from "./prompt-stash.ts";
import type { StashNotices } from "./stash-notices.ts";

export class StashCopyKeyAction implements KeyAction {
  constructor(
    private readonly prompt: Pick<Prompt, "text">,
    private readonly stash: PromptStash,
    private readonly notices: Pick<StashNotices, "nothingToStash">,
  ) {}

  async run(): Promise<void> {
    if (isBlank(this.prompt.text())) this.notices.nothingToStash();
    else await this.stash.put();
  }
}
