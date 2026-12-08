import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";

type Factory = Parameters<ExtensionContext["ui"]["addAutocompleteProvider"]>[0];
export type OmpAutocomplete = Parameters<Factory>[0];
type Item = Parameters<OmpAutocomplete["applyCompletion"]>[3];
type Suggestions = { items: Item[]; prefix: string };

export const OMP_SUGGESTIONS: Suggestions = { items: [{ value: "src/", label: "src/" }], prefix: "@src" };
export const OMP_APPLIED = { lines: ["omp applied"], cursorLine: 0, cursorCol: 11 };

export class OmpAutocompleteSpy implements OmpAutocomplete {
  readonly messages: string[] = [];

  async getSuggestions(lines: string[], line: number, col: number): Promise<Suggestions> {
    this.messages.push(`getSuggestions ${lines[line]} ${col}`);
    return OMP_SUGGESTIONS;
  }

  applyCompletion(_lines: string[], _line: number, _col: number, item: Item, prefix: string): typeof OMP_APPLIED {
    this.messages.push(`applyCompletion ${item.value} ${prefix}`);
    return OMP_APPLIED;
  }

  trySyncMentionCompletion(lines: string[], line: number, col: number): Suggestions {
    this.messages.push(`trySyncMentionCompletion ${lines[line]} ${col}`);
    return OMP_SUGGESTIONS;
  }

  async getMentionSuggestions(lines: string[], line: number, col: number): Promise<Suggestions> {
    this.messages.push(`getMentionSuggestions ${lines[line]} ${col}`);
    return OMP_SUGGESTIONS;
  }

  getInlineHint(lines: string[], line: number): string {
    this.messages.push(`getInlineHint ${lines[line]}`);
    return "hint";
  }
}
