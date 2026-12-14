import { expect, test } from "bun:test";
import type { Draft } from "../../../src/draft/draft.ts";
import type { RemoveResult } from "../../../src/draft/store-result.ts";
import type { ScopeFilter } from "../../../src/draft/scope.ts";
import { OmpDraftMentionProvider } from "../../../src/mention/omp-draft-mention-provider.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { ClockStub } from "../../helpers/clock-stub.ts";
import { CurrentScopeStub } from "../../helpers/current-scope-stub.ts";
import { DraftRankerSpy } from "../../helpers/draft-ranker-spy.ts";
import { DraftReaderSpy } from "../../helpers/draft-reader-spy.ts";
import { DraftWriterSpy } from "../../helpers/draft-writer-spy.ts";
import { OMP_APPLIED, OMP_SUGGESTIONS, OmpAutocompleteSpy } from "../../helpers/omp-autocomplete-spy.ts";
import { StashNoticesSpy } from "../../helpers/stash-notices-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const NOW = new Date(2026, 0, 10, 12, 0);
const HERE: ScopeFilter = { kind: "path", path: "/work/a" };
const FIX: Draft = {
  id: 2,
  text: "fix the retry loop",
  stashedAt: new Date(NOW.getTime() - 4 * 60_000),
  origin: { path: "/work/a" },
};
const README: Draft = { id: 1, text: "write the readme", origin: { path: "/work/a" } };
type OmpMentions = Pick<OmpAutocompleteSpy, "trySyncMentionCompletion" | "getMentionSuggestions">;

test("an @st: token gets the scope's drafts that match it, and any other text gets omp's own suggestions", async () => {
  const { sut, current, reader } = makeSUT();
  const provider = sut.factory(current);

  const ours = await provider.getSuggestions(["say @st:fix"], 0, 11);
  const theirs = await provider.getSuggestions(["say @src"], 0, 8);
  const hint = provider.getInlineHint?.(["say"], 0, 3);

  expect(ours).toEqual({
    items: [{ value: "2", label: "fix the retry loop", description: "4m  ~/a" }],
    prefix: "@st:fix",
  });
  expect(reader.filters).toEqual([HERE]);
  expect([theirs, hint]).toEqual([OMP_SUGGESTIONS, "hint"]);
  expect(current.messages).toEqual(["getSuggestions say @src 8", "getInlineHint say"]);
});

test("omp's own mention popup stays away from an @st: token and still serves any other text", async () => {
  const { sut, current } = makeSUT();
  const provider = sut.factory(current) as unknown as OmpMentions;

  const ours: unknown[] = [provider.trySyncMentionCompletion(["say @st:fix"], 0, 11)];
  ours.push(await provider.getMentionSuggestions(["say @st:fix"], 0, 11));
  const theirs = [provider.trySyncMentionCompletion(["say @src"], 0, 8)];
  theirs.push(await provider.getMentionSuggestions(["say @src"], 0, 8));

  expect(ours).toEqual([null, null]);
  expect(theirs).toEqual([OMP_SUGGESTIONS, OMP_SUGGESTIONS]);
  expect(current.messages).toEqual(["trySyncMentionCompletion say @src 8", "getMentionSuggestions say @src 8"]);
});

test("accepting an offered draft puts its text in place of the token and removes it, and omp applies its own rows", async () => {
  const { sut, current, writer } = makeSUT();
  const provider = sut.factory(current);
  await provider.getSuggestions(["say @st:fix"], 0, 11);

  const ours = provider.applyCompletion(["say @st:fix"], 0, 11, { value: "2", label: "fix the retry loop" }, "@st:fix");
  const theirs = provider.applyCompletion(["say @src"], 0, 8, { value: "src/", label: "src/" }, "@src");

  expect(ours).toEqual({ lines: ["say fix the retry loop"], cursorLine: 0, cursorCol: 22 });
  expect(writer.messages).toEqual(["remove 2"]);
  expect(theirs).toEqual(OMP_APPLIED);
  expect(current.messages).toEqual(["applyCompletion src/ @src"]);
});

test("a draft that @st: inserted but the stash could not remove, or had changed, is told", async () => {
  const accepted = async (removed: RemoveResult) => {
    const { sut, current, notices } = makeSUT({ removed });
    const provider = sut.factory(current);
    await provider.getSuggestions(["@st:"], 0, 4);
    provider.applyCompletion(["@st:"], 0, 4, { value: "2", label: "fix the retry loop" }, "@st:");
    return notices.messages;
  };

  expect(await accepted({ failed: "locked" })).toEqual(["notRemoved locked"]);
  expect(await accepted({ removed: 0 })).toEqual(["draftNotRemovedAsSeen"]);
});

test("the drafts join omp's popup once, however often they are added", () => {
  const { sut, popup } = makeSUT();

  sut.add();
  sut.add();

  expect(popup.factories).toEqual([sut.factory]);
});

test("Enter takes the highlighted draft while @st: lists drafts for the prompt as it stands, and sends otherwise", async () => {
  const { sut, current, popup } = makeSUT();
  const provider = sut.factory(current);
  popup.text = "say @st:fix";

  const unlisted = sut.input("\r");
  await provider.getSuggestions(["say @st:fix"], 0, 11);
  const listed = sut.input("\r");
  popup.text = "say @st:fix more";
  const changed = sut.input("\r");

  expect([unlisted, listed, changed]).toEqual([undefined, { data: "\t" }, undefined]);
});

test("Enter sends again once Escape has closed the drafts that @st: listed", async () => {
  const { sut, current, popup } = makeSUT();
  popup.text = "say @st:fix";
  await sut.factory(current).getSuggestions(["say @st:fix"], 0, 11);

  const escaped = sut.input("\x1b");
  const entered = sut.input("\r");

  expect([escaped, entered]).toEqual([undefined, undefined]);
});

test("the prompt's keys reach the drafts once, however often they are added", () => {
  const { sut, popup } = makeSUT();

  sut.add();
  sut.add();

  expect(popup.inputs).toEqual([sut.input]);
});

function makeSUT({ removed = { removed: 1 } as RemoveResult } = {}) {
  const current = new OmpAutocompleteSpy();
  const reader = new DraftReaderSpy([FIX, README]);
  const scope = new CurrentScopeStub(HERE);
  const ranker = new DraftRankerSpy();
  const clock = new ClockStub(NOW);
  const writer = new DraftWriterSpy({ stashed: 1 }, removed);
  const notices = new StashNoticesSpy();
  const popup = { factories: [] as unknown[], inputs: [] as unknown[], text: "" };
  const sut = new OmpDraftMentionProvider(
    () => ({
      ui: {
        addAutocompleteProvider: (factory) => popup.factories.push(factory),
        onTerminalInput: (input: (data: string) => unknown) => {
          popup.inputs.push(input);
          return () => {};
        },
        getEditorText: () => popup.text,
      },
    }),
    reader,
    scope,
    ranker,
    writer,
    notices,
    clock,
    new MeasuredTextCutter(Bun.stringWidth),
    "/work",
  );
  trackForMemoryLeaks(sut, "OmpDraftMentionProvider");
  trackForMemoryLeaks(current, "OmpAutocompleteSpy");
  trackForMemoryLeaks(reader, "DraftReaderSpy");
  trackForMemoryLeaks(scope, "CurrentScopeStub");
  trackForMemoryLeaks(ranker, "DraftRankerSpy");
  trackForMemoryLeaks(clock, "ClockStub");
  trackForMemoryLeaks(writer, "DraftWriterSpy");
  trackForMemoryLeaks(notices, "StashNoticesSpy");
  return { sut, current, reader, writer, notices, popup };
}
