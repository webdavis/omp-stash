import type { Markdown } from "../../src/picker/markdown.ts";

export class MarkdownSpy implements Markdown {
  rows(text: string, width: number, marks: string[]): string[] {
    return [`markdown ${JSON.stringify(text)} ${width} ${JSON.stringify(marks)}`];
  }
}
