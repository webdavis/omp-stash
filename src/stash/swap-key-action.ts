import type { Draft } from "../draft/draft.ts";
import type { DraftRestore } from "./draft-restore.ts";
import type { KeyAction } from "../keys/key-action.ts";
import type { Prompt } from "./prompt.ts";
import type { PromptStash } from "./prompt-stash.ts";
import type { StashNotices } from "./stash-notices.ts";

export class SwapKeyAction implements KeyAction {
  constructor(
    private readonly prompt: Prompt,
    private readonly stash: PromptStash,
    private readonly drafts: DraftRestore,
    private readonly notices: Pick<StashNotices, "draftNotRemovedAsSeen">,
  ) {}

  async run(): Promise<void> {
    const previous = (await this.drafts.newest()) as Draft;
    if ((await this.stash.put()) !== "stashed") return;
    this.prompt.replace("");
    if (this.drafts.chosen(previous, "append") === "changed in stash") this.notices.draftNotRemovedAsSeen();
  }
}
