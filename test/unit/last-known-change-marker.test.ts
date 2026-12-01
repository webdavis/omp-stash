import { expect, test } from "bun:test";
import { LastKnownChangeMarker } from "../../src/last-known-change-marker.ts";
import { ChangeMarkerStub } from "../helpers/change-marker-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { marker } = makeSUT(5);

  expect(marker.asked).toBe(0);
});

test("a failing marker returns the last one", () => {
  const { sut, marker } = makeSUT(5);
  sut.changeMarker();
  marker.value = new Error("marker failed");

  const last = sut.changeMarker();

  expect(last).toBe(5);
});

function makeSUT(value: number) {
  const marker = new ChangeMarkerStub(value);
  const sut = new LastKnownChangeMarker(marker);
  trackForMemoryLeaks(sut, "LastKnownChangeMarker");
  trackForMemoryLeaks(marker, "ChangeMarkerStub");
  return { sut, marker };
}
