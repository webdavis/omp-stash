import { realpathSync } from "node:fs";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { MeasuredTextCutter } from "./picker/measured-text-cutter.ts";
import { NodeRealPaths } from "./place/node-real-paths.ts";
import { OmpGlyphs } from "./picker/omp-glyphs.ts";
import { OmpMarkdown } from "./picker/omp-markdown.ts";
import { ompKeyboardView } from "./picker/omp-keyboard-view.ts";
import { ompPickerNode } from "./picker/omp-picker-node.ts";
import type { Outside } from "./omp-stash-with.ts";
import { ProcessEnvironment } from "./place/process-environment.ts";
import { realDatabase } from "./database/real-database.ts";
import { SystemClock } from "./clock/system-clock.ts";
import { XdgStashPath } from "./stash-file/xdg-stash-path.ts";

function importOmpPluginLoaderOnFirstRead() {
  return import("@oh-my-pi/pi-coding-agent/extensibility/plugins/loader");
}

export function realOutside(omp: ExtensionAPI): Outside {
  const environment = new ProcessEnvironment(process.env);
  const stashPath = new XdgStashPath(environment);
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
    database: (notices) => realDatabase(stashPath, notices),
    sheet: ompPickerNode,
    keyboard: ompKeyboardView,
    textCutter: new MeasuredTextCutter(Bun.stringWidth),
    glyphs: new OmpGlyphs(),
    markdown: new OmpMarkdown(),
  };
}
