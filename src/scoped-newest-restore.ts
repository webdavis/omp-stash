import { isBlank } from "./blank-text.ts";
import type { CurrentScope } from "./current-scope.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { NewestRestore, NewestRestored } from "./newest-restore.ts";
import type { Prompt } from "./prompt.ts";
import type { StashNotices } from "./stash-notices.ts";

export class ScopedNewestRestore implements NewestRestore {
  constructor(
    private readonly scope: CurrentScope,
    private readonly prompt: Prompt,
    private readonly reader: DraftReader,
    private readonly writer: DraftWriter,
    private readonly notices: Pick<StashNotices, "notRemoved">,
  ) {}

  async intoBlankPrompt(): Promise<NewestRestored> {
    const filter = await this.scope.filter();
    if (!isBlank(this.prompt.text())) return "prompt taken";
    const [draft] = this.reader.list(filter, 1);
    if (draft === undefined) return "nothing stashed";
    this.prompt.replace(draft.text);
    const removal = this.writer.remove([draft.id]);
    if ("failed" in removal) this.notices.notRemoved(removal.failed);
    return "restored";
  }
}
