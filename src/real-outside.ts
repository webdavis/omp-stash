import { closeSync, mkdirSync, openSync, realpathSync, statSync } from "node:fs";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { BunDatabaseOpener } from "./bun-database-opener.ts";
import { BunSleeper } from "./bun-sleeper.ts";
import { ConfiguredDatabaseOpener } from "./configured-database-opener.ts";
import { DiskStashFile } from "./disk-stash-file.ts";
import { MeasuredTextCutter } from "./measured-text-cutter.ts";
import { MigratedDatabaseOpener } from "./migrated-database-opener.ts";
import { NodeFileIdentity } from "./node-file-identity.ts";
import { NodeFileSystem } from "./node-file-system.ts";
import { NodeRealPaths } from "./node-real-paths.ts";
import type { Outside } from "./omp-stash-with.ts";
import { ProcessEnvironment } from "./process-environment.ts";
import { reactiveCanvas } from "./reactive-canvas.ts";
import { RetryingDatabaseOpener } from "./retrying-database-opener.ts";
import { SystemClock } from "./system-clock.ts";
import { UserVersionSchema } from "./user-version-schema.ts";
import { XdgStashPath } from "./xdg-stash-path.ts";

function importOmpPluginLoaderOnFirstRead() {
  return import("@oh-my-pi/pi-coding-agent/extensibility/plugins/loader");
}

export function realOutside(omp: ExtensionAPI): Outside {
  const environment = new ProcessEnvironment(process.env);
  const stashPath = new XdgStashPath(environment);
  const file = new DiskStashFile(new NodeFileSystem(mkdirSync, (path, mode) => closeSync(openSync(path, "a", mode))));
  return {
    omp,
    startupFolder: process.cwd(),
    environment,
    clock: new SystemClock(() => new Date()),
    realPaths: new NodeRealPaths(realpathSync),
    stashPath,
    pluginSettings: async (plugin, cwd) => {
      const { getPluginSettings } = await importOmpPluginLoaderOnFirstRead();
      return getPluginSettings(plugin, cwd);
    },
    databaseOpener: (notices) =>
      new RetryingDatabaseOpener(
        new MigratedDatabaseOpener(
          new ConfiguredDatabaseOpener(new BunDatabaseOpener(stashPath, file)),
          new UserVersionSchema(),
          notices,
        ),
        new BunSleeper(Bun.sleepSync),
      ),
    fileIdentity: new NodeFileIdentity(stashPath, (path) => statSync(path, { throwIfNoEntry: false })),
    canvas: reactiveCanvas,
    textCutter: new MeasuredTextCutter(Bun.stringWidth),
  };
}
