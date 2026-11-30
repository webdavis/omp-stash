import { expect, test } from "bun:test";
import { SessionSwitch } from "../../src/session-switch.ts";
import { SettingsStub } from "../helpers/settings-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  makeSUT({ asked: false });
});

test("it starts at the setting", () => {
  const { sut } = makeSUT({ autoRestore: true });

  const on = sut.isOn();

  expect(on).toBe(true);
});

function makeSUT({ asked = true, autoRestore = false } = {}) {
  const settings = new SettingsStub(asked ? { autoRestore } : undefined);
  const sut = new SessionSwitch(settings);
  trackForMemoryLeaks(sut, "SessionSwitch");
  trackForMemoryLeaks(settings, "SettingsStub");
  return { sut, settings };
}
