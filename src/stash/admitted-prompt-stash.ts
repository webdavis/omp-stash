import type { Admission } from "./admission.ts";
import type { DraftWriter } from "../draft/draft-writer.ts";
import type { Origins } from "./origins.ts";
import type { Prompt } from "./prompt.ts";
import type { PromptStash, PutOutcome } from "./prompt-stash.ts";
import type { StashNotices } from "./stash-notices.ts";

export class AdmittedPromptStash implements PromptStash {
  constructor(
    private readonly prompt: Pick<Prompt, "text">,
    private readonly origins: Origins,
    private readonly admission: Admission,
    private readonly writer: Pick<DraftWriter, "add">,
    private readonly notices: Pick<StashNotices, "refused" | "failed">,
  ) {}

  async put(): Promise<PutOutcome> {
    const origin = await this.origins.now();
    const text = this.prompt.text();
    const verdict = this.admission.check(text);
    if (!verdict.admitted) {
      this.notices.refused(verdict.reason);
      return "refused";
    }
    const result = this.writer.add({ text, origin });
    if ("failed" in result) {
      this.notices.failed(result.failed);
      return "failed";
    }
    return "stashed";
  }
}
