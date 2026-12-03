import type { Place } from "../draft/scope.ts";

export interface CurrentPlace {
  now(): Promise<Place>;
}
