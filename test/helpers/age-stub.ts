import type { Age } from "../../src/age.ts";

export class AgeStub implements Age {
  constructor(private readonly allowed: boolean) {}

  since(): string {
    if (!this.allowed) throw new Error("the age was asked");
    return "4m";
  }
}
