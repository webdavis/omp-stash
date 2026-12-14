import type { PreviewMemory } from "./preview-memory.ts";

export class RunPreviewMemory implements PreviewMemory {
  private remembered = true;

  shown(): boolean {
    return this.remembered;
  }

  remember(shown: boolean): void {
    this.remembered = shown;
  }
}
