import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import type { Clock } from "../clock/clock.ts";
import type { CurrentScope } from "../draft/current-scope.ts";
import type { Draft } from "../draft/draft.ts";
import type { DraftReader } from "../draft/draft-reader.ts";
import type { DraftWriter } from "../draft/draft-writer.ts";
import type { DraftRanker } from "../picker/draft-ranker.ts";
import type { TextCutter } from "../picker/text-cutter.ts";
import type { StashNotices } from "../stash/stash-notices.ts";
import {
  MENTION_TOKEN,
  mentionApplied,
  mentionAt,
  mentionRowsOf,
  type Mention,
  type MentionApplied,
  type MentionRow,
} from "./draft-mention.ts";

type Factory = Parameters<ExtensionContext["ui"]["addAutocompleteProvider"]>[0];
type Autocomplete = Parameters<Factory>[0];
type Item = Parameters<Autocomplete["applyCompletion"]>[3];
type Overrides = Record<string, (...args: never[]) => unknown>;

const ENTER = /^(?:\r|\n|\x1b\[13(?:;1(?::1)?)?u)$/;
const ESCAPE = /^\x1b(?:\[27(?:;1(?::1)?)?u)?$/;
const TAB = "\t";

export class OmpDraftMentionProvider {
  private offered: readonly Draft[] = [];
  private listedFor: string | undefined;
  private added = false;

  constructor(
    private readonly context: () => {
      ui: Pick<ExtensionContext["ui"], "addAutocompleteProvider" | "onTerminalInput" | "getEditorText">;
    },
    private readonly reader: DraftReader,
    private readonly scope: CurrentScope,
    private readonly ranker: DraftRanker,
    private readonly writer: Pick<DraftWriter, "remove">,
    private readonly notices: Pick<StashNotices, "notRemoved" | "draftNotRemovedAsSeen">,
    private readonly clock: Clock,
    private readonly cutter: Pick<TextCutter, "cut">,
    private readonly home: string | undefined,
  ) {}

  add(): void {
    if (this.added) return;
    this.added = true;
    const { ui } = this.context();
    ui.addAutocompleteProvider(this.factory);
    ui.onTerminalInput(this.input);
  }

  readonly input = (data: string): { data: string } | undefined => {
    if (ESCAPE.test(data)) this.listedFor = undefined;
    return ENTER.test(data) && this.listedFor !== undefined && this.listedFor === this.context().ui.getEditorText()
      ? { data: TAB }
      : undefined;
  };

  readonly factory = (current: Autocomplete): Autocomplete => {
    const inner = current as unknown as Partial<Record<string, (...args: unknown[]) => unknown>>;
    const mentionOn = (lines: string[], line: number, col: number) => mentionAt(lines[line] ?? "", col);
    const overrides: Overrides = {
      getSuggestions: (lines: string[], line: number, col: number, ...rest: []) => {
        const mention = mentionOn(lines, line, col);
        return mention ? this.suggestions(lines, mention) : current.getSuggestions(lines, line, col, ...rest);
      },
      trySyncMentionCompletion: (lines: string[], line: number, col: number, ...rest: unknown[]) =>
        mentionOn(lines, line, col) ? null : inner.trySyncMentionCompletion?.call(current, lines, line, col, ...rest),
      getMentionSuggestions: (lines: string[], line: number, col: number, ...rest: unknown[]) =>
        mentionOn(lines, line, col)
          ? Promise.resolve(null)
          : inner.getMentionSuggestions?.call(current, lines, line, col, ...rest),
      applyCompletion: (lines: string[], line: number, col: number, item: Item, prefix: string) =>
        prefix.startsWith(MENTION_TOKEN)
          ? this.applied(lines, line, col, item.value, prefix)
          : current.applyCompletion(lines, line, col, item, prefix),
    };
    return new Proxy(current, {
      get: (target, key) => {
        if (typeof key === "string" && Object.hasOwn(overrides, key)) return overrides[key];
        const value: unknown = Reflect.get(target, key);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  };

  private async suggestions(
    lines: string[],
    { prefix, query }: Mention,
  ): Promise<{ items: MentionRow[]; prefix: string }> {
    const ranked = this.ranker.rank(this.reader.list(await this.scope.filter()), query);
    this.offered = ranked.map(({ draft }) => draft);
    this.listedFor = ranked.length > 0 ? lines.join("\n") : undefined;
    return { items: mentionRowsOf(ranked, this.clock.now(), this.home, this.cutter), prefix };
  }

  private applied(lines: string[], line: number, col: number, id: string, prefix: string): MentionApplied {
    const draft = this.offered.find((offered) => String(offered.id) === id);
    if (draft === undefined) return { lines, cursorLine: line, cursorCol: col };
    const removal = this.writer.remove([draft]);
    if ("failed" in removal) this.notices.notRemoved(removal.failed);
    else if (removal.removed === 0) this.notices.draftNotRemovedAsSeen();
    return mentionApplied(lines, line, col, draft.text, prefix);
  }
}
