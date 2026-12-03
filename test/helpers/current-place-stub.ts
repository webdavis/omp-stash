import type { CurrentPlace } from "../../src/place/current-place.ts";
import type { Place } from "../../src/draft/scope.ts";

export class CurrentPlaceStub implements CurrentPlace {
  constructor(public place: Place | undefined) {}

  async now(): Promise<Place> {
    if (this.place === undefined) throw new Error("the place was asked");
    return this.place;
  }
}
