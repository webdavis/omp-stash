import type { ListWindow } from "./list-window.ts";

export class FollowingListWindow implements ListWindow {
  private top = 0;

  topFor(first: number, last: number, total: number, room: number): number {
    if (last < this.top + room) this.top = Math.min(this.top, first);
    else this.top = last - room + 1;
    this.top = Math.max(0, Math.min(this.top, total - room));
    return this.top;
  }
}
