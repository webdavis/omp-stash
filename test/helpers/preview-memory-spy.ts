import type { PreviewMemory } from "../../src/picker/preview-memory.ts";

export class PreviewMemorySpy implements PreviewMemory {
  readonly messages: string[] = [];

  constructor(private readonly remembered = true) {}

  shown(): boolean {
    return this.remembered;
  }

  remember(shown: boolean): void {
    this.messages.push(`remember ${shown}`);
  }
}
