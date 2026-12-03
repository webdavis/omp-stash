import type { Place } from "../stash/scope.ts";

export interface CurrentPlace {
  now(): Promise<Place>;
}
