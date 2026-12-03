import { expect, test } from "bun:test";
import { OmpPluginSettingsStore } from "../../../src/settings/omp-plugin-settings-store.ts";
import { OmpPluginSettingsSpy } from "../../helpers/omp-plugin-settings-spy.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("constructing it does not message its collaborators", () => {
  const { omp } = makeSUT();

  expect(omp.messages).toEqual([]);
});

test("read asks omp for the plugin's settings in the working folder", async () => {
  const { sut, omp } = makeSUT();

  await sut.read("@webdavis/omp-stash", "/work");

  expect(omp.messages).toEqual(["getPluginSettings @webdavis/omp-stash /work"]);
});

test("read answers the settings omp gives", async () => {
  const { sut } = makeSUT();

  expect(await sut.read("@webdavis/omp-stash", "/work")).toEqual({ stashKey: "alt+s" });
});

function makeSUT() {
  const omp = new OmpPluginSettingsSpy();
  const sut = new OmpPluginSettingsStore(omp.getPluginSettings);
  trackForMemoryLeaks(sut, "OmpPluginSettingsStore");
  trackForMemoryLeaks(omp, "OmpPluginSettingsSpy");
  return { sut, omp };
}
