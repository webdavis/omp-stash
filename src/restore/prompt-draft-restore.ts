import { isBlank } from "../draft/blank-text.ts";
import type { CurrentScope } from "../draft/current-scope.ts";
import type { Draft } from "../draft/draft.ts";
import type { DraftReader } from "../draft/draft-reader.ts";
import type { ChosenOutcome, DraftRestore, NewestOutcome, RestoreHow } from "../stash/draft-restore.ts";
import type { DraftWriter } from "../draft/draft-writer.ts";
import type { PromptInsertion } from "./prompt-insertion.ts";
import type { Prompt } from "../stash/prompt.ts";
import type { StashNotices } from "../stash/stash-notices.ts";

const BETWEEN_DRAFTS = "\n\n";

export class PromptDraftRestore implements DraftRestore {
  constructor(
    private readonly scope: CurrentScope,
    private readonly prompt: Prompt,
    private readonly insertion: PromptInsertion,
    private readonly reader: DraftReader,
    private readonly writer: DraftWriter,
    private readonly notices: Pick<StashNotices, "notRemoved" | "draftNotRemovedAsSeen">,
  ) {}

  async newest(): Promise<Draft | undefined> {
    return this.reader.list(await this.scope.filter(), 1)[0];
  }

  async newestIntoBlankPrompt(): Promise<NewestOutcome> {
    const filter = await this.scope.filter();
    if (!isBlank(this.prompt.text())) return "prompt taken";
    const [draft] = this.reader.list(filter, 1);
    if (draft === undefined) return "nothing stashed";
    this.prompt.replace(draft.text);
    if (this.remove([draft]) === "changed in stash") this.notices.draftNotRemovedAsSeen();
    return "restored";
  }

  chosen(drafts: readonly Draft[], how: RestoreHow): ChosenOutcome {
    this.copied(drafts, how);
    return this.remove(drafts);
  }

  copied(drafts: readonly Draft[], how: RestoreHow): void {
    this.place(drafts.map((draft) => draft.text).join(BETWEEN_DRAFTS), how);
  }

  private place(text: string, how: RestoreHow): void {
    if (how === "insert") return this.insertion.insertAtCursor(text);
    const current = this.prompt.text();
    if (isBlank(current)) this.prompt.replace(text);
    else this.prompt.replace(how === "prepend" ? `${text}\n${current}` : `${current}\n${text}`);
  }

  private remove(drafts: readonly Draft[]): ChosenOutcome {
    const removal = this.writer.remove(drafts);
    if ("failed" in removal) {
      this.notices.notRemoved(removal.failed);
      return "failed";
    }
    return removal.removed < drafts.length ? "changed in stash" : "removed";
  }
}
