import { renderMarkdown } from "@oh-my-pi/pi-tui/text/markdown/render";
import { currentTheme } from "@oh-my-pi/pi-tui/theme/runtime";
import type { Markdown } from "./markdown.ts";

export class OmpMarkdown implements Markdown {
  rows(text: string, width: number, marks: string[]): string[] {
    return renderMarkdown(text, width, {
      theme: currentTheme(),
      marks: marks.map((t) => ({ t, s: "error strong" })),
    });
  }
}
