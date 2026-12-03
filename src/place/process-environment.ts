import type { Environment } from "./environment.ts";

export class ProcessEnvironment implements Environment {
  constructor(private readonly variables: Record<string, string | undefined>) {}

  get(name: string): string | undefined {
    return this.variables[name];
  }
}
