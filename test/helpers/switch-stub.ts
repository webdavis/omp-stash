import type { Switch } from "../../src/switch.ts";

export class SwitchStub implements Switch {
  constructor(private on: boolean) {}

  isOn(): boolean {
    return this.on;
  }

  toggle(): boolean {
    this.on = !this.on;
    return this.on;
  }
}
