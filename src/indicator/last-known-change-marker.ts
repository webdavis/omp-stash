import type { ChangeMarker } from "../draft/change-marker.ts";

export class LastKnownChangeMarker implements ChangeMarker {
  private lastMarker = 0;

  constructor(private readonly marker: ChangeMarker) {}

  changeMarker(): number {
    try {
      this.lastMarker = this.marker.changeMarker();
    } catch {}
    return this.lastMarker;
  }
}
