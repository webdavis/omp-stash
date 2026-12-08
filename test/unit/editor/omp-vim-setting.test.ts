import { expect, test } from "bun:test";
import { Settings } from "@oh-my-pi/pi-coding-agent/config/settings";
import { OmpVimSetting } from "../../../src/editor/omp-vim-setting.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("vim mode is off and starts in insert mode unless omp's settings say otherwise", () => {
  const { sut } = makeSUT({});

  expect([sut.on(), sut.startMode()]).toEqual([false, "insert"]);
});

test("omp's vim mode and start mode settings are read", () => {
  const { sut } = makeSUT({ "tui.vimMode": true, "tui.vimStartMode": "normal" });

  expect([sut.on(), sut.startMode()]).toEqual([true, "normal"]);
});

function makeSUT(overrides: Record<string, unknown>) {
  const sut = new OmpVimSetting(Settings.isolated(overrides));
  trackForMemoryLeaks(sut, "OmpVimSetting");
  return { sut };
}
