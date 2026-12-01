import type { ChangeMarker } from "../../src/change-marker.ts";

export class ChangeMarkerStub implements ChangeMarker {
  asked = 0;

  constructor(public value: number | Error) {}

  changeMarker(): number {
    this.asked += 1;
    if (this.value instanceof Error) throw this.value;
    return this.value;
  }
}
