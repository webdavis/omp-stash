import { isBlank } from "../draft/blank-text.ts";
import type { CurrentScope } from "../draft/current-scope.ts";
import type { Draft } from "../draft/draft.ts";
import type { DraftReader } from "../draft/draft-reader.ts";
import type { DraftRestore, NewestOutcome, RestoreHow } from "../stash/draft-restore.ts";
import type { DraftWriter } from "../draft/draft-writer.ts";
import type { PromptInsertion } from "./prompt-insertion.ts";
import type { Prompt } from "../stash/prompt.ts";
import type { StashNotices } from "../stash/stash-notices.ts";

export class PromptDraftRestore implements DraftRestore {
  constructor(
    private readonly scope: CurrentScope,
    private readonly prompt: Prompt,
    private readonly insertion: PromptInsertion,
    private readonly reader: DraftReader,
    private readonly writer: DraftWriter,
    private readonly notices: Pick<StashNotices, "notRemoved" | "draftNotRemovedAsSeen">,
  ) {}

  async newestIntoBlankPrompt(): Promise<NewestOutcome> {
    const filter = await this.scope.filter();
    if (!isBlank(this.prompt.text())) return "prompt taken";
    const [draft] = this.reader.list(filter, 1);
    if (draft === undefined) return "nothing stashed";
    this.prompt.replace(draft.text);
    this.remove(draft);
    return "restored";
  }

  chosen(draft: Draft, how: RestoreHow): void {
    this.place(draft.text, how);
    this.remove(draft);
  }

  private place(text: string, how: RestoreHow): void {
    if (how === "insert") return this.insertion.insertAtCursor(text);
    const current = this.prompt.text();
    if (isBlank(current)) this.prompt.replace(text);
    else this.prompt.replace(how === "prepend" ? `${text}\n${current}` : `${current}\n${text}`);
  }

  private remove(draft: Draft): void {
    const removal = this.writer.remove([draft]);
    if ("failed" in removal) this.notices.notRemoved(removal.failed);
    else if (removal.removed < 1) this.notices.draftNotRemovedAsSeen();
  }
}
