import type { EditorScroll } from "../editor/draft-editor.ts";
import type { TextWindow } from "./text-window.ts";

export class FollowingTextWindow implements TextWindow {
  private top = 0;
  private seq = 0;

  topFor(row: number, total: number, room: number, scroll?: EditorScroll): number {
    if (scroll && scroll.seq !== this.seq) {
      this.seq = scroll.seq;
      this.top = "by" in scroll ? this.top + scroll.by : requestedTopOf(scroll.to, row, room);
    }
    this.top = Math.max(Math.min(this.top, row), row - room + 1);
    this.top = Math.max(0, Math.min(this.top, total - room));
    return this.top;
  }
}

function requestedTopOf(to: "center" | "top" | "bottom", row: number, room: number): number {
  if (to === "top") return row;
  if (to === "bottom") return row - room + 1;
  return row - Math.floor(room / 2);
}
