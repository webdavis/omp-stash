import type { Age } from "../../src/age.ts";

export class AgeStub implements Age {
  constructor(private readonly age: string | undefined) {}

  since(): string {
    if (this.age === undefined) throw new Error("the age was asked");
    return this.age;
  }
}
