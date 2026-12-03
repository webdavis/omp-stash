import type { StoreObserver } from "../../src/stash/store-observer.ts";

export class StoreObserverSpy implements StoreObserver {
  readonly messages: string[] = [];

  async changed(): Promise<void> {
    this.messages.push("changed");
  }
}
