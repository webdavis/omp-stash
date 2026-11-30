import { isBlank } from "./blank-text.ts";
import type { Admission } from "./admission.ts";
import type { CurrentScope } from "./current-scope.ts";
import type { DraftReader } from "./draft-reader.ts";
import type { DraftWriter } from "./draft-writer.ts";
import type { KeyAction } from "./key-action.ts";
import type { Origins } from "./origins.ts";
import type { Prompt } from "./prompt.ts";
import type { Restorer } from "./restorer.ts";
import type { StashNotices } from "./stash-notices.ts";

export class StashKeyAction implements KeyAction {
  constructor(
    private readonly prompt: Prompt,
    private readonly origins: Origins,
    private readonly admission: Admission,
    private readonly reader: DraftReader,
    private readonly writer: DraftWriter,
    private readonly scope: CurrentScope,
    private readonly restorer: Restorer,
    private readonly notices: StashNotices,
  ) {}

  async run(): Promise<void> {
    if (isBlank(this.prompt.text())) await this.restore();
    else await this.stash();
  }

  private async restore(): Promise<void> {
    const filter = await this.scope.filter();
    if (!isBlank(this.prompt.text())) return;
    const [draft] = this.reader.list(filter, 1);
    if (draft === undefined) {
      this.notices.nothingStashed();
      return;
    }
    this.restorer.intoBlankPrompt(draft.text);
    const removal = this.writer.remove([draft.id]);
    if ("failed" in removal) this.notices.notRemoved(removal.failed);
  }

  private async stash(): Promise<void> {
    const origin = await this.origins.now();
    const text = this.prompt.text();
    const verdict = this.admission.check(text);
    if (!verdict.admitted) {
      this.notices.refused(verdict.reason);
      return;
    }
    const result = this.writer.add({ text, origin });
    if ("failed" in result) {
      this.notices.failed(result.failed);
      return;
    }
    this.prompt.replace("");
  }
}
