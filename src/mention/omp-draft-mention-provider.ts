import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import type { Clock } from "../clock/clock.ts";
import type { CurrentScope } from "../draft/current-scope.ts";
import type { DraftReader } from "../draft/draft-reader.ts";
import type { DraftRanker } from "../picker/draft-ranker.ts";
import type { TextCutter } from "../picker/text-cutter.ts";
import { mentionAt, mentionRowsOf, type Mention, type MentionRow } from "./draft-mention.ts";

type Factory = Parameters<ExtensionContext["ui"]["addAutocompleteProvider"]>[0];
type Autocomplete = Parameters<Factory>[0];
type Overrides = Record<string, (...args: never[]) => unknown>;

export class OmpDraftMentionProvider {
  constructor(
    private readonly reader: DraftReader,
    private readonly scope: CurrentScope,
    private readonly ranker: DraftRanker,
    private readonly clock: Clock,
    private readonly cutter: Pick<TextCutter, "cut">,
    private readonly home: string | undefined,
  ) {}

  readonly factory = (current: Autocomplete): Autocomplete => {
    const inner = current as unknown as Partial<Record<string, (...args: unknown[]) => unknown>>;
    const mentionOn = (lines: string[], line: number, col: number) => mentionAt(lines[line] ?? "", col);
    const overrides: Overrides = {
      getSuggestions: (lines: string[], line: number, col: number, ...rest: []) => {
        const mention = mentionOn(lines, line, col);
        return mention ? this.suggestions(mention) : current.getSuggestions(lines, line, col, ...rest);
      },
      trySyncMentionCompletion: (lines: string[], line: number, col: number, ...rest: unknown[]) =>
        mentionOn(lines, line, col) ? null : inner.trySyncMentionCompletion?.call(current, lines, line, col, ...rest),
      getMentionSuggestions: (lines: string[], line: number, col: number, ...rest: unknown[]) =>
        mentionOn(lines, line, col)
          ? Promise.resolve(null)
          : inner.getMentionSuggestions?.call(current, lines, line, col, ...rest),
    };
    return new Proxy(current, {
      get: (target, key) => {
        if (typeof key === "string" && Object.hasOwn(overrides, key)) return overrides[key];
        const value: unknown = Reflect.get(target, key);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  };

  private async suggestions({ prefix, query }: Mention): Promise<{ items: MentionRow[]; prefix: string }> {
    const ranked = this.ranker.rank(this.reader.list(await this.scope.filter()), query);
    return { items: mentionRowsOf(ranked, this.clock.now(), this.home, this.cutter), prefix };
  }
}
