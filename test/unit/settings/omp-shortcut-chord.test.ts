import { expect, test } from "bun:test";
import type { KeyId } from "@oh-my-pi/pi-coding-agent";
import { ExtensionRunner } from "@oh-my-pi/pi-coding-agent/extensibility/extensions/runner";
import { shortcutChord } from "../../../src/settings/shortcut-chord.ts";

type RunnerArguments = ConstructorParameters<typeof ExtensionRunner>;
type Extension = RunnerArguments[0][number];

const PRINTABLE = Array.from({ length: 0x7e - 0x20 }, (_, index) => String.fromCharCode(0x21 + index));
const KEYS = [...PRINTABLE.filter((character) => character === character.toLowerCase()), "space", "f1", "pageUp"];
const PAIRS: [string, string][] = KEYS.flatMap((key) => [
  [`shift+${key}`, key],
  [`super+shift+${key}`, `super+${key}`],
]);

function ompKeepsOneHandler(keys: string[]): boolean {
  const path = "omp-stash";
  const shortcuts: Extension["shortcuts"] = new Map(
    keys.map((key) => [key as KeyId, { shortcut: key as KeyId, handler: () => {}, extensionPath: path }]),
  );
  const omp = new ExtensionRunner(
    [{ path, shortcuts } as Extension],
    {} as RunnerArguments[1],
    "",
    {} as RunnerArguments[3],
    {} as RunnerArguments[4],
  );
  return omp.getShortcuts().size === 1;
}

test("two key names are the same chord exactly when omp's extension runner keeps one handler for both", () => {
  const omp = PAIRS.map((pair) => ({ pair, same: ompKeepsOneHandler(pair) }));

  const chords = PAIRS.map((pair) => ({ pair, same: shortcutChord(pair[0]) === shortcutChord(pair[1]) }));

  expect(chords).toEqual(omp);
});
