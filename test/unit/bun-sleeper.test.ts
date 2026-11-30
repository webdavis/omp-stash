import { expect, test } from "bun:test";
import { BunSleeper } from "../../src/bun-sleeper.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { pause } = makeSUT();

  expect(pause.messages).toEqual([]);
});

class PauseSpy {
  readonly messages: string[] = [];

  sleepSync = (milliseconds: number): void => {
    this.messages.push(`sleep ${milliseconds}`);
  };
}

function makeSUT() {
  const pause = new PauseSpy();
  const sut = new BunSleeper(pause.sleepSync);
  trackForMemoryLeaks(sut, "BunSleeper");
  trackForMemoryLeaks(pause, "PauseSpy");
  return { sut, pause };
}
