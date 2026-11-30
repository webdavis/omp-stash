import type { Prompt } from "../../src/prompt.ts";

export class PromptSpy implements Prompt {
  readonly messages: { replace: string }[] = [];

  constructor(private readonly current: string) {}

  text(): string {
    return this.current;
  }

  replace(text: string): void {
    this.messages.push({ replace: text });
  }
}
