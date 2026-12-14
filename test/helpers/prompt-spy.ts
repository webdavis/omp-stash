import type { Prompt } from "../../src/stash/prompt.ts";

export class PromptSpy implements Prompt {
  readonly messages: { replace: string }[] = [];
  private asked = 0;

  constructor(
    private reads: string | string[],
    private readonly journal: string[] = [],
  ) {}

  text(): string {
    const texts = [this.reads].flat();
    return texts[Math.min(this.asked++, texts.length - 1)];
  }

  replace(text: string): void {
    this.messages.push({ replace: text });
    this.journal.push(`replace ${JSON.stringify(text)}`);
  }

  type(text: string): void {
    this.reads = text;
    this.asked = 0;
  }
}
