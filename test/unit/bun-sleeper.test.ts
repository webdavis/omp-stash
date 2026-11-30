import { expect, test } from "bun:test";
import { BunSleeper } from "../../src/bun-sleeper.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { pause } = makeSUT();

  expect(pause.messages).toEqual([]);
});

test("sleeps for the milliseconds it is given", () => {
  const { sut, pause } = makeSUT();

  sut.sleep(250);

  expect(pause.messages).toEqual(["sleep 250"]);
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
