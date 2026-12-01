import { expect, test } from "bun:test";
import type { ChangeMarker } from "../../src/change-marker.ts";
import { LastKnownChangeMarker } from "../../src/last-known-change-marker.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { marker } = makeSUT();

  expect(marker.messages).toEqual([]);
});

test("a failing marker returns the last one", () => {
  const { sut } = makeSUT({ markers: [5] });
  sut.changeMarker();

  const marker = sut.changeMarker();

  expect(marker).toBe(5);
});

class ChangeMarkerStub implements ChangeMarker {
  readonly messages: string[] = [];
  private asked = 0;

  constructor(private readonly outcomes: (number | Error)[]) {}

  changeMarker(): number {
    this.messages.push("changeMarker");
    const outcome = this.outcomes[this.asked++] ?? new Error("marker failed");
    if (outcome instanceof Error) throw outcome;
    return outcome;
  }
}

function makeSUT({ markers = [] as (number | Error)[] } = {}) {
  const marker = new ChangeMarkerStub(markers);
  const sut = new LastKnownChangeMarker(marker);
  trackForMemoryLeaks(sut, "LastKnownChangeMarker");
  trackForMemoryLeaks(marker, "ChangeMarkerStub");
  return { sut, marker };
}
