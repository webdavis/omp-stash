import type { TextWindow } from "./text-window.ts";

export class FollowingTextWindow implements TextWindow {
  private top = 0;

  topFor(row: number, total: number, room: number): number {
    this.top = Math.max(Math.min(this.top, row), row - room + 1);
    this.top = Math.max(0, Math.min(this.top, total - room));
    return this.top;
  }
}
