import { expect, test } from "bun:test";
import { canonicalKeyId, type KeyId } from "@oh-my-pi/pi-coding-agent/config/keybindings/key-id";
import { isShortcutName } from "../../../src/settings/shortcut-name.ts";

function ompVerdict<const Name extends string>(name: Name, accepted: Name extends KeyId ? true : false) {
  return { name, accepted };
}

const VERDICTS = [
  ompVerdict("alt+s", true),
  ompVerdict("alt+shift+s", true),
  ompVerdict("shift+alt+z", true),
  ompVerdict("alt+return", true),
  ompVerdict("ctrl+esc", true),
  ompVerdict("super+shift+alt+ctrl+f12", true),
  ompVerdict("ctrl++", true),
  ompVerdict("ctrl+pageUp", true),
  ompVerdict("?", true),
  ompVerdict("a", true),
  ompVerdict("ctrl+\u0000", false),
  ompVerdict("alt+f13", false),
  ompVerdict("alt+alt+s", false),
  ompVerdict("hyper+s", false),
  ompVerdict("Alt+s", false),
  ompVerdict("alt+S", false),
  ompVerdict("ctrl+pageup", false),
  ompVerdict("ctrl+é", false),
  ompVerdict("ctrl+", false),
  ompVerdict("alt+s alt+d", false),
  ompVerdict("  ", false),
  ompVerdict("", false),
];

test("a name is a shortcut exactly when omp's shortcut type accepts it", () => {
  const verdicts = VERDICTS.map(({ name }) => ({ name, accepted: isShortcutName(name) }));

  expect(verdicts).toEqual(VERDICTS);
});

test("omp's canonical id of every accepted name is itself an accepted name", () => {
  const accepted = VERDICTS.filter(({ accepted }) => accepted).map(({ name }) => canonicalKeyId(name));

  const verdicts = accepted.map((id) => ({ id, accepted: isShortcutName(id) }));

  expect(verdicts).toEqual(accepted.map((id) => ({ id, accepted: true })));
});
