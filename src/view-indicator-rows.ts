import type { Age } from "./age.ts";
import type { ContextLabel } from "./context-label.ts";

export class ViewIndicatorRows {
  constructor(
    private readonly age: Age,
    private readonly context: ContextLabel,
  ) {}
}
