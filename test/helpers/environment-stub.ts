import type { Environment } from "../../src/place/environment.ts";

export class EnvironmentStub implements Environment {
  constructor(private readonly variables: Record<string, string> | undefined) {}

  get(name: string): string | undefined {
    if (this.variables === undefined) throw new Error("the environment was asked");
    return this.variables[name];
  }
}
