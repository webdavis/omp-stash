import { expect, test } from "bun:test";
import type { ScopeFilter } from "../../src/scope.ts";
import { StoreChangePoller } from "../../src/store-change-poller.ts";
import type { Ticker } from "../../src/ticker.ts";
import { ChangeMarkerStub } from "../helpers/change-marker-stub.ts";
import { CurrentScopeStub } from "../helpers/current-scope-stub.ts";
import { SessionKindStub } from "../helpers/session-kind-stub.ts";
import { StoreObserverSpy } from "../helpers/store-observer-spy.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

const IN_SCOPE: ScopeFilter = { kind: "path", path: "/work/a" };
const ELSEWHERE: ScopeFilter = { kind: "path", path: "/work/b" };

test("constructing it does not message its collaborators", () => {
  const { marker, observer, ticker } = makeSUT();

  expect(marker.asked).toBe(0);
  expect(observer.messages).toEqual([]);
  expect(ticker.messages).toEqual([]);
});

test("start tells the observer", async () => {
  const { sut, observer } = makeSUT();

  await sut.start();

  expect(observer.messages).toEqual(["changed"]);
});

test("the ticker runs every 250 milliseconds", async () => {
  const { sut, ticker } = makeSUT();

  await sut.start();

  expect(ticker.messages).toEqual(["every 250"]);
});

test("a tick with a moved marker tells the observer", async () => {
  const { sut, marker, ticker, observer } = makeSUT();
  await sut.start();
  marker.value = 2;

  await ticker.fire();

  expect(observer.messages).toEqual(["changed", "changed"]);
});

test("a tick with the same marker tells nobody", async () => {
  const { sut, ticker, observer } = makeSUT();
  await sut.start();

  await ticker.fire();

  expect(observer.messages).toEqual(["changed"]);
});

test("a tick after a change of scope tells the observer", async () => {
  const { sut, scope, ticker, observer } = makeSUT();
  await sut.start();
  scope.scope = ELSEWHERE;

  await ticker.fire();

  expect(observer.messages).toEqual(["changed", "changed"]);
});

test("a change is told once", async () => {
  const { sut, marker, ticker, observer } = makeSUT();
  await sut.start();
  marker.value = 2;

  await ticker.fire();
  await ticker.fire();

  expect(observer.messages).toEqual(["changed", "changed"]);
});

test("a tick that fails is ignored", async () => {
  const { sut, marker, ticker, observer } = makeSUT();
  await sut.start();
  marker.value = new Error("no database");

  await ticker.fire();

  expect(observer.messages).toEqual(["changed"]);
});

test("start with a store that cannot be read still starts the ticker", async () => {
  const { sut, marker, ticker, observer } = makeSUT();
  marker.value = new Error("no database");

  await sut.start();

  expect(observer.messages).toEqual(["changed"]);
  expect(ticker.messages).toEqual(["every 250"]);
});

test("starting again stops the previous ticker", async () => {
  const { sut, ticker } = makeSUT();

  await sut.start();
  await sut.start();

  expect(ticker.messages).toEqual(["every 250", "stop", "every 250"]);
});

test("start with no screen or in a subagent does nothing", async () => {
  const { sut, marker, observer, ticker } = makeSUT({ interactiveMain: false });

  await sut.start();

  expect(marker.asked).toBe(0);
  expect(observer.messages).toEqual([]);
  expect(ticker.messages).toEqual([]);
});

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

function makeSUT({ interactiveMain = true } = {}) {
  const marker = new ChangeMarkerStub(1);
  const scope = new CurrentScopeStub(IN_SCOPE);
  const observer = new StoreObserverSpy();
  const ticker = new TickerSpy();
  const kind = new SessionKindStub(interactiveMain);
  const sut = new StoreChangePoller(marker, scope, observer, ticker, kind);
  trackForMemoryLeaks(sut, "StoreChangePoller");
  trackForMemoryLeaks(marker, "ChangeMarkerStub");
  trackForMemoryLeaks(scope, "CurrentScopeStub");
  trackForMemoryLeaks(observer, "StoreObserverSpy");
  trackForMemoryLeaks(ticker, "TickerSpy");
  trackForMemoryLeaks(kind, "SessionKindStub");
  return { sut, marker, scope, observer, ticker };
}
