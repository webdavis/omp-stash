import { realpathSync } from "node:fs";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { settings as ompSettings } from "@oh-my-pi/pi-coding-agent/config/settings";
import { copyToClipboard, readTextFromClipboard } from "@oh-my-pi/pi-coding-agent/utils/clipboard";
import { getEditorCommand } from "@oh-my-pi/pi-coding-agent/utils/external-editor";
import { OmpClipboard } from "./clipboard/omp-clipboard.ts";
import { MeasuredTextCutter } from "./picker/measured-text-cutter.ts";
import { NodeRealPaths } from "./place/node-real-paths.ts";
import { OmpGlyphs } from "./picker/omp-glyphs.ts";
import { OmpMarkdown } from "./picker/omp-markdown.ts";
import { OmpExternalEditor } from "./picker/omp-external-editor.ts";
import { OmpVimEngine } from "./vim/omp-vim-engine.ts";
import { OmpVimSetting } from "./editor/omp-vim-setting.ts";
import { NodeThemeFiles } from "./theme/node-theme-files.ts";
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
  const vimSetting = new OmpVimSetting(ompSettings);
  const clipboard = new OmpClipboard(copyToClipboard, readTextFromClipboard);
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
    vimSetting,
    vimEngines: (buffer) =>
      new OmpVimEngine(
        buffer,
        () => vimSetting.startMode(),
        clipboard,
        () => vimSetting.yanksToClipboard(),
      ),
    externalEditor: new OmpExternalEditor(getEditorCommand),
    clipboard,
    themeFiles: new NodeThemeFiles(),
  };
}
