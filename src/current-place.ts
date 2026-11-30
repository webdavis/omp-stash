import type { Place } from "./scope.ts";

export interface CurrentPlace {
  now(): Promise<Place>;
}
