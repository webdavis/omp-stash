import { expect, test } from "bun:test";
import type { ChangeMarker } from "../../src/change-marker.ts";
import type { CurrentScope } from "../../src/current-scope.ts";
import type { Draft } from "../../src/draft.ts";
import { IndicatorStoreObserver } from "../../src/indicator-store-observer.ts";
import type { IndicatorRow, IndicatorSnapshot } from "../../src/indicator.ts";
import type { IndicatorRows } from "../../src/indicator-rows.ts";
import type { IndicatorSurface } from "../../src/indicator-surface.ts";
import type { ScopeFilter } from "../../src/scope.ts";
import type { Placement, StashSettings, View } from "../../src/stash-settings.ts";
import type { Ticker } from "../../src/ticker.ts";
import { DraftReaderStub } from "../helpers/draft-reader-stub.ts";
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
  const { reader, indicatorRows, surface, ticker } = makeSUT();

  expect(reader.messages).toEqual([]);
  expect(indicatorRows.snapshots).toEqual([]);
  expect(surface.messages).toEqual([]);
  expect(ticker.messages).toEqual([]);
});

test("start draws the rows for the scope", async () => {
  const { sut, reader, surface } = makeSUT();

  await sut.start();

  expect(reader.filters[0]).toEqual(IN_SCOPE);
  expect(surface.messages).toEqual(["show fix the retry loop above"]);
});

test("the snapshot holds the drafts, the count, auto-restore and both keys", async () => {
  const { sut, indicatorRows } = makeSUT({ settings: { stashKey: "ctrl+s", pickKey: "ctrl+p" }, autoRestore: true });

  await sut.start();

  expect(indicatorRows.snapshots).toEqual([
    { drafts: [NEWEST, OLDER], count: 2, autoRestore: true, stashKey: "ctrl+s", pickKey: "ctrl+p" },
  ]);
});

test("the rows follow the view, placement and list size settings", async () => {
  const { sut, indicatorRows, surface } = makeSUT({ settings: { view: "preview", placement: "below", listSize: 3 } });

  await sut.start();

  expect(indicatorRows.options).toEqual([{ view: "preview", placement: "below", listSize: 3 }]);
  expect(surface.messages).toEqual(["show fix the retry loop below"]);
});

test("a list view reads as many drafts as the list size", async () => {
  const { sut, reader } = makeSUT({ settings: { view: "list", listSize: 3 } });

  await sut.start();

  expect(reader.messages[0]).toBe("list path 3");
});

test("a summary view reads one draft", async () => {
  const { sut, reader } = makeSUT({ settings: { view: "summary", listSize: 3 } });

  await sut.start();

  expect(reader.messages[0]).toBe("list path 1");
});

test("a preview view reads one draft", async () => {
  const { sut, reader } = makeSUT({ settings: { view: "preview", listSize: 3 } });

  await sut.start();

  expect(reader.messages[0]).toBe("list path 1");
});

test("start with nothing stashed draws nothing", async () => {
  const { sut, surface } = makeSUT({ drafts: [], rows: [] });

  await sut.start();

  expect(surface.messages).toEqual(["hide"]);
});

test("a store change redraws", async () => {
  const { sut, indicatorRows, surface } = makeSUT();

  await sut.start();
  indicatorRows.rows = [{ kind: "draft", text: "newer thought" }];
  await sut.changed();

  expect(surface.messages).toEqual(["show fix the retry loop above", "show newer thought above"]);
});

test("emptying the stack hides the indicator", async () => {
  const { sut, indicatorRows, surface } = makeSUT();

  await sut.start();
  indicatorRows.rows = [];
  await sut.changed();

  expect(surface.messages).toEqual(["show fix the retry loop above", "hide"]);
});

test("the ticker runs every 250 milliseconds", async () => {
  const { sut, ticker } = makeSUT();

  await sut.start();

  expect(ticker.messages).toEqual(["every 250"]);
});

test("a tick with a moved marker redraws", async () => {
  const { sut, marker, indicatorRows, surface } = makeSUT();

  await sut.start();
  marker.value = 2;
  indicatorRows.rows = [{ kind: "draft", text: "from another program" }];
  await sut.tick();

  expect(surface.messages).toEqual(["show fix the retry loop above", "show from another program above"]);
});

test("a tick with the same marker does nothing", async () => {
  const { sut, surface } = makeSUT();

  await sut.start();
  await sut.tick();

  expect(surface.messages).toEqual(["show fix the retry loop above"]);
});

test("a tick after a change of scope redraws", async () => {
  const { sut, scope, indicatorRows, surface } = makeSUT();

  await sut.start();
  scope.scope = ELSEWHERE;
  indicatorRows.rows = [{ kind: "draft", text: "from another folder" }];
  await sut.tick();

  expect(surface.messages).toEqual(["show fix the retry loop above", "show from another folder above"]);
});

test("the ticker's run checks for a change", async () => {
  const { sut, marker, ticker, indicatorRows, surface } = makeSUT();

  await sut.start();
  marker.value = 2;
  indicatorRows.rows = [{ kind: "draft", text: "from another program" }];
  await ticker.fire();

  expect(surface.messages).toEqual(["show fix the retry loop above", "show from another program above"]);
});

test("starting again stops the previous ticker", async () => {
  const { sut, ticker } = makeSUT();

  await sut.start();
  await sut.start();

  expect(ticker.messages).toEqual(["every 250", "stop", "every 250"]);
});

test("start with no screen or in a subagent draws nothing", async () => {
  const { sut, reader, surface, ticker } = makeSUT({ interactiveMain: false });

  await sut.start();

  expect(reader.messages).toEqual([]);
  expect(surface.messages).toEqual([]);
  expect(ticker.messages).toEqual([]);
});

test("a store change with no screen draws nothing", async () => {
  const { sut, surface } = makeSUT({ interactiveMain: false });

  await sut.changed();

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

class ChangeMarkerStub implements ChangeMarker {
  constructor(public value: number) {}

  changeMarker(): number {
    return this.value;
  }
}

class ScopeStub implements CurrentScope {
  constructor(public scope: ScopeFilter) {}

  async filter(): Promise<ScopeFilter> {
    return this.scope;
  }
}

class GatedScope extends ScopeStub {
  constructor(
    scope: ScopeFilter,
    private readonly gates: Promise<ScopeFilter>[],
  ) {
    super(scope);
  }

  override async filter(): Promise<ScopeFilter> {
    return this.gates.shift() ?? super.filter();
  }
}

class IndicatorRowsSpy implements IndicatorRows {
  readonly snapshots: IndicatorSnapshot[] = [];
  readonly options: { view: View; placement: Placement; listSize: number }[] = [];

  constructor(public rows: IndicatorRow[]) {}

  rowsFor(
    snapshot: IndicatorSnapshot,
    options: { view: View; placement: Placement; listSize: number },
  ): IndicatorRow[] {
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

class TickerSpy implements Ticker {
  readonly messages: string[] = [];
  private run: (() => void) | undefined;

  every(milliseconds: number, run: () => void): () => void {
    this.messages.push(`every ${milliseconds}`);
    this.run = run;
    return () => this.messages.push("stop");
  }

  fire(): void {
    return this.run?.();
  }
}

function makeSUT({
  drafts = [NEWEST, OLDER] as Draft[],
  rows = [ROW] as IndicatorRow[],
  settings: overrides = {} as Partial<StashSettings>,
  autoRestore = false,
  interactiveMain = true,
  gates = [] as Promise<ScopeFilter>[],
} = {}) {
  const reader = new DraftReaderStub(drafts);
  const marker = new ChangeMarkerStub(1);
  const scope = new GatedScope(IN_SCOPE, gates);
  const settings = new SettingsStub(overrides);
  const autoRestoreSwitch = new SwitchStub(autoRestore);
  const indicatorRows = new IndicatorRowsSpy(rows);
  const surface = new IndicatorSurfaceSpy();
  const ticker = new TickerSpy();
  const kind = new SessionKindStub(interactiveMain);
  const sut = new IndicatorStoreObserver(
    reader,
    marker,
    scope,
    settings,
    autoRestoreSwitch,
    indicatorRows,
    surface,
    ticker,
    kind,
  );
  trackForMemoryLeaks(sut, "IndicatorStoreObserver");
  trackForMemoryLeaks(reader, "DraftReaderStub");
  trackForMemoryLeaks(marker, "ChangeMarkerStub");
  trackForMemoryLeaks(scope, "ScopeStub");
  trackForMemoryLeaks(settings, "SettingsStub");
  trackForMemoryLeaks(autoRestoreSwitch, "SwitchStub");
  trackForMemoryLeaks(indicatorRows, "IndicatorRowsSpy");
  trackForMemoryLeaks(surface, "IndicatorSurfaceSpy");
  trackForMemoryLeaks(ticker, "TickerSpy");
  trackForMemoryLeaks(kind, "SessionKindStub");
  return { sut, reader, marker, scope, settings, indicatorRows, surface, ticker };
}
