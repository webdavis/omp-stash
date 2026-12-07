import type { TextCutter } from "./text-cutter.ts";

const ELLIPSIS = "…";
const GRAPHEMES = new Intl.Segmenter();

export class MeasuredTextCutter implements TextCutter {
  constructor(private readonly measure: (text: string) => number) {}

  widthOf(text: string): number {
    return this.measure(text);
  }

  cut(text: string, width: number): string {
    if (this.measure(text) <= width) return text;
    let kept = "";
    for (const { segment } of GRAPHEMES.segment(text)) {
      if (this.measure(kept + segment + ELLIPSIS) > width) break;
      kept += segment;
    }
    return kept + ELLIPSIS;
  }

  pad(text: string, width: number): string {
    return text + " ".repeat(Math.max(0, width - this.measure(text)));
  }
}
