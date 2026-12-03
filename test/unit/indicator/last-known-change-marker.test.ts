import { expect, test } from "bun:test";
import { LastKnownChangeMarker } from "../../../src/indicator/last-known-change-marker.ts";
import { ChangeMarkerSpy } from "../../helpers/change-marker-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { marker } = makeSUT(5);

  expect(marker.asked).toBe(0);
});

test("a working marker passes each new value through", () => {
  const { sut, marker } = makeSUT(5);
  const first = sut.changeMarker();
  marker.value = 6;

  const second = sut.changeMarker();

  expect([first, second]).toEqual([5, 6]);
});

test("a failing marker returns the last one", () => {
  const { sut, marker } = makeSUT(5);
  sut.changeMarker();
  marker.value = new Error("marker failed");

  const last = sut.changeMarker();

  expect(last).toBe(5);
});

function makeSUT(value: number) {
  const marker = new ChangeMarkerSpy(value);
  const sut = new LastKnownChangeMarker(marker);
  trackForMemoryLeaks(sut, "LastKnownChangeMarker");
  trackForMemoryLeaks(marker, "ChangeMarkerSpy");
  return { sut, marker };
}
