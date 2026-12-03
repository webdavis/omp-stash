import type { Admission } from "./admission.ts";
import { isBlank } from "../draft/blank-text.ts";
import type { DraftRestore } from "./draft-restore.ts";
import type { DraftWriter } from "../draft/draft-writer.ts";
import type { KeyAction } from "../keys/key-action.ts";
import type { Origins } from "./origins.ts";
import type { Prompt } from "./prompt.ts";
import type { StashNotices } from "./stash-notices.ts";

export class StashKeyAction implements KeyAction {
  constructor(
    private readonly prompt: Prompt,
    private readonly origins: Origins,
    private readonly admission: Admission,
    private readonly writer: DraftWriter,
    private readonly drafts: DraftRestore,
    private readonly notices: Pick<StashNotices, "nothingStashed" | "refused" | "failed">,
  ) {}

  async run(): Promise<void> {
    if (isBlank(this.prompt.text())) await this.restore();
    else await this.stash();
  }

  private async restore(): Promise<void> {
    if ((await this.drafts.newestIntoBlankPrompt()) === "nothing stashed") this.notices.nothingStashed();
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
