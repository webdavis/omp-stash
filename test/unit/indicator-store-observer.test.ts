import { expect, test } from "bun:test";
import type { Draft } from "../../src/draft.ts";
import { IndicatorStoreObserver } from "../../src/indicator-store-observer.ts";
import type { IndicatorRow, IndicatorSnapshot } from "../../src/indicator.ts";
import type { IndicatorOptions, IndicatorRows } from "../../src/indicator-rows.ts";
import type { IndicatorSurface } from "../../src/indicator-surface.ts";
import type { ScopeFilter } from "../../src/scope.ts";
import type { Placement, StashSettings } from "../../src/stash-settings.ts";
import type { Ticker } from "../../src/ticker.ts";
import { ChangeMarkerSpy } from "../helpers/change-marker-spy.ts";
import { CurrentScopeStub } from "../helpers/current-scope-stub.ts";
import { DraftReaderSpy } from "../helpers/draft-reader-spy.ts";
import { SessionKindStub } from "../helpers/session-kind-stub.ts";
import { SettingsStub } from "../helpers/settings-stub.ts";
import { SwitchStub } from "../helpers/switch-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const IN_SCOPE: ScopeFilter = { kind: "path", path: "/work/a" };
const ELSEWHERE: ScopeFilter = { kind: "path", path: "/work/b" };
const NEWEST: Draft = { id: 9, text: "fix the retry loop", origin: {} };
const OLDER: Draft = { id: 8, text: "write the readme", origin: {} };
const ROW: IndicatorRow = { kind: "draft", text: "fix the retry loop" };

test("constructing it does not message its collaborators", () => {
  const { reader, indicatorRows, surface, marker, ticker } = makeSUT();

  expect(reader.messages).toEqual([]);
  expect(indicatorRows.snapshots).toEqual([]);
  expect(surface.messages).toEqual([]);
  expect(marker.asked).toBe(0);
  expect(ticker.messages).toEqual([]);
});

test("start draws the indicator", async () => {
  const { sut, surface } = makeSUT();

  await sut.start();

  expect(surface.messages).toEqual(["show fix the retry loop above"]);
});

test("the ticker runs every 250 milliseconds", async () => {
  const { sut, ticker } = makeSUT();

  await sut.start();

  expect(ticker.messages).toEqual(["every 250"]);
});

test("a tick with a moved marker redraws", async () => {
  const { sut, marker, ticker, surface } = makeSUT();
  await sut.start();
  marker.value = 2;

  await ticker.fire();

  expect(surface.messages).toEqual(["show fix the retry loop above", "show fix the retry loop above"]);
});

test("a tick that redraws resolves the scope once", async () => {
  const { sut, marker, scope, ticker, surface } = makeSUT();
  await sut.start();
  marker.value = 2;
  const askedBefore = scope.asked;

  await ticker.fire();

  expect(scope.asked - askedBefore).toBe(1);
  expect(surface.messages).toEqual(["show fix the retry loop above", "show fix the retry loop above"]);
});

test("a tick with the same marker draws nothing", async () => {
  const { sut, ticker, surface } = makeSUT();
  await sut.start();

  await ticker.fire();

  expect(surface.messages).toEqual(["show fix the retry loop above"]);
});

test("a tick after a change of scope redraws for the new scope", async () => {
  const { sut, scope, ticker, reader, surface } = makeSUT();
  await sut.start();
  scope.scope = ELSEWHERE;

  await ticker.fire();

  expect(surface.messages).toEqual(["show fix the retry loop above", "show fix the retry loop above"]);
  expect(reader.filters.at(-1)).toEqual(ELSEWHERE);
});

test("a change is drawn once", async () => {
  const { sut, marker, ticker, surface } = makeSUT();
  await sut.start();
  marker.value = 2;

  await ticker.fire();
  await ticker.fire();

  expect(surface.messages).toEqual(["show fix the retry loop above", "show fix the retry loop above"]);
});

test("a tick that fails is ignored", async () => {
  const { sut, marker, ticker, surface } = makeSUT();
  await sut.start();
  marker.value = new Error("no database");

  await ticker.fire();

  expect(surface.messages).toEqual(["show fix the retry loop above"]);
});

test("start with a store that cannot be read still draws and starts the ticker", async () => {
  const { sut, marker, ticker, surface } = makeSUT();
  marker.value = new Error("no database");

  await sut.start();

  expect(surface.messages).toEqual(["show fix the retry loop above"]);
  expect(ticker.messages).toEqual(["every 250"]);
});

test("starting again stops the previous ticker", async () => {
  const { sut, ticker } = makeSUT();

  await sut.start();
  await sut.start();

  expect(ticker.messages).toEqual(["every 250", "stop", "every 250"]);
});

test("start with no screen or in a subagent does nothing", async () => {
  const { sut, marker, surface, ticker } = makeSUT({ interactiveMain: false });

  await sut.start();

  expect(marker.asked).toBe(0);
  expect(surface.messages).toEqual([]);
  expect(ticker.messages).toEqual([]);
});

test("a store change draws the rows for the scope", async () => {
  const { sut, reader, surface } = makeSUT();

  await sut.changed();

  expect(reader.filters[0]).toEqual(IN_SCOPE);
  expect(surface.messages).toEqual(["show fix the retry loop above"]);
});

test("the snapshot holds the drafts, the count, auto-restore and both keys", async () => {
  const { sut, indicatorRows } = makeSUT({ settings: { stashKey: "ctrl+s", pickKey: "ctrl+p" }, autoRestore: true });

  await sut.changed();

  expect(indicatorRows.snapshots).toEqual([
    { drafts: [NEWEST, OLDER], count: 2, autoRestore: true, stashKey: "ctrl+s", pickKey: "ctrl+p" },
  ]);
});

test("the rows follow the view, placement and list size settings", async () => {
  const { sut, indicatorRows, surface } = makeSUT({ settings: { view: "preview", placement: "below", listSize: 3 } });

  await sut.changed();

  expect(indicatorRows.options).toEqual([{ view: "preview", placement: "below", listSize: 3 }]);
  expect(surface.messages).toEqual(["show fix the retry loop below"]);
});

test("it reads as many drafts as the rows need", async () => {
  const { sut, reader } = makeSUT({ draftsNeeded: 3 });

  await sut.changed();

  expect(reader.messages[0]).toBe("list path 3");
});

test("no rows hide the indicator", async () => {
  const { sut, surface } = makeSUT({ drafts: [], rows: [] });

  await sut.changed();

  expect(surface.messages).toEqual(["hide"]);
});

test("a later store change redraws", async () => {
  const { sut, indicatorRows, surface } = makeSUT();
  await sut.changed();
  indicatorRows.rows = [{ kind: "draft", text: "newer thought" }];

  await sut.changed();

  expect(surface.messages).toEqual(["show fix the retry loop above", "show newer thought above"]);
});

test("a store change with no screen or in a subagent draws nothing", async () => {
  const { sut, reader, surface } = makeSUT({ interactiveMain: false });

  await sut.changed();

  expect(reader.messages).toEqual([]);
  expect(surface.messages).toEqual([]);
});

test("overlapping draws leave only the latest rows", async () => {
  let releaseFirst: (filter: ScopeFilter) => void = () => {};
  let releaseSecond: (filter: ScopeFilter) => void = () => {};
  const first = new Promise<ScopeFilter>((resolve) => (releaseFirst = resolve));
  const second = new Promise<ScopeFilter>((resolve) => (releaseSecond = resolve));
  const { sut, reader, surface } = makeSUT({ gates: [first, second] });

  const earlier = sut.changed();
  const later = sut.changed();
  releaseSecond(ELSEWHERE);
  await later;
  releaseFirst(IN_SCOPE);
  await earlier;

  expect(surface.messages).toEqual(["show fix the retry loop above"]);
  expect(reader.filters).toEqual([ELSEWHERE, ELSEWHERE]);
});

test("a redraw that fails is ignored", async () => {
  const { sut, surface } = makeSUT({ gates: [Promise.reject(new Error("no folder"))] });

  await sut.changed();

  expect(surface.messages).toEqual([]);
});

class GatedScopeStub extends CurrentScopeStub {
  asked = 0;

  constructor(
    scope: ScopeFilter,
    private readonly gates: Promise<ScopeFilter>[],
  ) {
    super(scope);
  }

  override async filter(): Promise<ScopeFilter> {
    this.asked += 1;
    return this.gates.shift() ?? super.filter();
  }
}

class TickerSpy implements Ticker {
  readonly messages: string[] = [];
  private run: (() => unknown) | undefined;

  every(milliseconds: number, run: () => unknown): () => void {
    this.messages.push(`every ${milliseconds}`);
    this.run = run;
    return () => this.messages.push("stop");
  }

  async fire(): Promise<void> {
    await this.run?.();
  }
}

class IndicatorRowsSpy implements IndicatorRows {
  readonly snapshots: IndicatorSnapshot[] = [];
  readonly options: IndicatorOptions[] = [];

  constructor(
    public rows: IndicatorRow[],
    private readonly needed: number,
  ) {}

  draftsNeeded(): number {
    return this.needed;
  }

  rowsFor(snapshot: IndicatorSnapshot, options: IndicatorOptions): IndicatorRow[] {
    this.snapshots.push(snapshot);
    this.options.push(options);
    return this.rows;
  }
}

class IndicatorSurfaceSpy implements IndicatorSurface {
  readonly messages: string[] = [];

  show(rows: IndicatorRow[], placement: Placement): void {
    this.messages.push(`show ${rows.map((row) => row.text).join("|")} ${placement}`);
  }

  hide(): void {
    this.messages.push("hide");
  }
}

function makeSUT({
  drafts = [NEWEST, OLDER] as Draft[],
  rows = [ROW] as IndicatorRow[],
  draftsNeeded = 2,
  settings: overrides = {} as Partial<StashSettings>,
  autoRestore = false,
  interactiveMain = true,
  gates = [] as Promise<ScopeFilter>[],
} = {}) {
  const reader = new DraftReaderSpy(drafts);
  const scope = new GatedScopeStub(IN_SCOPE, gates);
  const settings = new SettingsStub(overrides);
  const autoRestoreSwitch = new SwitchStub(autoRestore);
  const indicatorRows = new IndicatorRowsSpy(rows, draftsNeeded);
  const surface = new IndicatorSurfaceSpy();
  const kind = new SessionKindStub(interactiveMain);
  const marker = new ChangeMarkerSpy(1);
  const ticker = new TickerSpy();
  const sut = new IndicatorStoreObserver(
    reader,
    scope,
    settings,
    autoRestoreSwitch,
    indicatorRows,
    surface,
    kind,
    marker,
    ticker,
  );
  trackForMemoryLeaks(sut, "IndicatorStoreObserver");
  trackForMemoryLeaks(marker, "ChangeMarkerSpy");
  trackForMemoryLeaks(ticker, "TickerSpy");
  trackForMemoryLeaks(reader, "DraftReaderSpy");
  trackForMemoryLeaks(scope, "GatedScopeStub");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(autoRestoreSwitch, "SwitchStub");
  trackForMemoryLeaks(indicatorRows, "IndicatorRowsSpy");
  trackForMemoryLeaks(surface, "IndicatorSurfaceSpy");
  trackForMemoryLeaks(kind, "SessionKindStub");
  return { sut, reader, scope, indicatorRows, surface, marker, ticker };
}
