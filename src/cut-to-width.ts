const ELLIPSIS = "…";
const GRAPHEMES = new Intl.Segmenter();

export function cutToWidth(text: string, width: number): string {
  if (Bun.stringWidth(text) <= width) return text;
  let kept = "";
  for (const { segment } of GRAPHEMES.segment(text)) {
    if (Bun.stringWidth(kept + segment + ELLIPSIS) > width) break;
    kept += segment;
  }
  return kept + ELLIPSIS;
}
