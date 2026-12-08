import type { ExtensionAPI, ExtensionContext, ExtensionRender } from "@oh-my-pi/pi-coding-agent";
import type { KeyAction } from "./keys/key-action.ts";
import { StashCopyKeyAction } from "./stash/stash-copy-key-action.ts";
import { SwapKeyAction } from "./stash/swap-key-action.ts";
import { AdmittedPromptStash } from "./stash/admitted-prompt-stash.ts";
import type { AcceptedMessage } from "./restore/accepted-message.ts";
import { AutoRestoreSwitch } from "./restore/auto-restore-switch.ts";
import { AutoRestore } from "./restore/auto-restore.ts";
import { CachedProjectDetector } from "./place/cached-project-detector.ts";
import type { Clock } from "./clock/clock.ts";
import { CurrentContext } from "./current-context.ts";
import type { Database } from "./database/database.ts";
import { DetectedOrigins } from "./place/detected-origins.ts";
import { EnglishCommandNotices } from "./notices/english-command-notices.ts";
import { KeyedOnceGuard } from "./notices/keyed-once-guard.ts";
import { EnglishSetupNotices } from "./notices/english-setup-notices.ts";
import { EnglishStashNotices } from "./notices/english-stash-notices.ts";
import type { Environment } from "./place/environment.ts";
import { SettingPickerKeys } from "./picker/setting-picker-keys.ts";
import { GitProjectDetector } from "./place/git-project-detector.ts";
import { GuardedDraftReader } from "./stash/guarded-draft-reader.ts";
import { HeldNotifier } from "./notices/held-notifier.ts";
import { InteractiveMainGate } from "./session/interactive-main-gate.ts";
import { IndicatorStoreObserver } from "./indicator/indicator-store-observer.ts";
import { KeyRegistration } from "./keys/key-registration.ts";
import { CHIP_GLYPHS, LabelChipDetector } from "./stash/label-chip-detector.ts";
import { LastKnownChangeMarker } from "./indicator/last-known-change-marker.ts";
import { NotifyingDraftWriter } from "./stash/notifying-draft-writer.ts";
import { acceptedMessageOf } from "./restore/omp-accepted-message.ts";
import { OmpCommandRunner } from "./place/omp-command-runner.ts";
import { OmpIndicatorSurface } from "./indicator/omp-indicator-surface.ts";
import { OmpKeyBinder } from "./keys/omp-key-binder.ts";
import { OmpKeyConflicts } from "./keys/omp-key-conflicts.ts";
import { OmpNotifier } from "./notices/omp-notifier.ts";
import { OmpPluginSettingsStore } from "./settings/omp-plugin-settings-store.ts";
import { OmpPromptInsertion } from "./restore/omp-prompt-insertion.ts";
import {
  OmpPromptPicker,
  type KeyboardView,
  type MountedSheet,
  type SheetPointer,
} from "./picker/omp-prompt-picker.ts";
import { OmpPrompt } from "./restore/omp-prompt.ts";
import { OmpSessionKind } from "./session/omp-session-kind.ts";
import { OmpTicker } from "./indicator/omp-ticker.ts";
import { OmpDraftMentionProvider } from "./mention/omp-draft-mention-provider.ts";
import { OmpWorkplace } from "./place/omp-workplace.ts";
import { OpenPickerModel } from "./picker/open-picker-model.ts";
import type { PickerSheet } from "./picker/picker-sheet.ts";
import { PickKeyAction } from "./picker/pick-key-action.ts";
import { ProjectCurrentPlace } from "./place/project-current-place.ts";
import { PromptDraftRestore } from "./restore/prompt-draft-restore.ts";
import type { RealPaths } from "./place/real-paths.ts";
import { SettingCurrentScope } from "./place/setting-current-scope.ts";
import type { Place } from "./draft/scope.ts";
import type { SetupNotices } from "./settings/setup-notices.ts";
import { SqliteChangeMarker } from "./database/sqlite-change-marker.ts";
import { SqliteDraftReader } from "./database/sqlite-draft-reader.ts";
import { SqliteDraftWriter } from "./database/sqlite-draft-writer.ts";
import { MAX_DRAFT_CHARACTERS, StashAdmission } from "./stash/stash-admission.ts";
import { StashCommand } from "./command/stash-command.ts";
import { StashKeyAction } from "./stash/stash-key-action.ts";
import type { StashPath } from "./stash-file/stash-path.ts";
import { SubsequenceDraftRanker } from "./picker/subsequence-draft-ranker.ts";
import { RunPreviewMemory } from "./picker/run-preview-memory.ts";
import { FollowingListWindow } from "./picker/following-list-window.ts";
import { FollowingTextWindow } from "./picker/following-text-window.ts";
import type { Glyphs } from "./picker/glyphs.ts";
import type { Markdown } from "./picker/markdown.ts";
import type { ExternalEditor } from "./picker/external-editor.ts";
import type { Clipboard } from "./clipboard/clipboard.ts";
import { SettingDraftEditors } from "./editor/setting-draft-editors.ts";
import type { VimEngines } from "./editor/vim-engine.ts";
import type { VimSetting } from "./editor/vim-setting.ts";
import { EnglishThemeNotices } from "./notices/english-theme-notices.ts";
import { SettingThemes } from "./theme/setting-themes.ts";
import type { ThemeFiles } from "./theme/theme-files.ts";
import { themesFolderOf } from "./theme/themes-folder.ts";
import type { TextCutter } from "./picker/text-cutter.ts";
import { ValidatedSettings } from "./settings/validated-settings.ts";
import { ViewIndicatorRows } from "./indicator/view-indicator-rows.ts";

const GIT_TIMEOUT_MS = 1000;
const PROJECT_CACHE_MS = 30_000;

type Omp = Pick<ExtensionAPI, "on" | "exec" | "registerShortcut" | "registerCommand" | "getShortcutConflict">;

export type Outside = {
  omp: Omp;
  startupFolder: string;
  environment: Environment;
  clock: Clock;
  realPaths: RealPaths;
  stashPath: StashPath;
  pluginSettings: (plugin: string, cwd: string) => Promise<Record<string, unknown>>;
  database: (notices: SetupNotices) => Database;
  sheet: (look: () => PickerSheet, pointed: (pointer: SheetPointer) => boolean) => MountedSheet<ExtensionRender>;
  keyboard: KeyboardView<ExtensionRender>;
  textCutter: TextCutter;
  glyphs: Glyphs;
  markdown: Markdown;
  vimSetting: VimSetting;
  vimEngines: VimEngines;
  externalEditor: ExternalEditor;
  clipboard: Clipboard;
  themeFiles: ThemeFiles;
};

export async function ompStashWith(outside: Outside): Promise<void> {
  const { omp } = outside;
  const current = new CurrentContext<ExtensionContext>();
  const notifier = new HeldNotifier(new OmpNotifier(current.get));
  const stashNotices = new EnglishStashNotices(notifier, MAX_DRAFT_CHARACTERS, new KeyedOnceGuard());
  const setupNotices = new EnglishSetupNotices(notifier, new KeyedOnceGuard());
  const settings = new ValidatedSettings(new OmpPluginSettingsStore(outside.pluginSettings), setupNotices);
  const themes = new SettingThemes(
    settings,
    themesFolderOf(outside.environment),
    outside.themeFiles,
    new EnglishThemeNotices(notifier, new KeyedOnceGuard()),
  );
  const gate = new InteractiveMainGate(new OmpSessionKind(current.get));
  const prompt = new OmpPrompt(current.get);
  const workplace = new OmpWorkplace(current.get, outside.environment, outside.realPaths);

  const git = new GitProjectDetector(
    new OmpCommandRunner((command, args, options) => omp.exec(command, args, options)),
    GIT_TIMEOUT_MS,
  );
  const places = new ProjectCurrentPlace(workplace, new CachedProjectDetector(git, outside.clock, PROJECT_CACHE_MS));
  const scope = new SettingCurrentScope(settings, places);
  const origins = new DetectedOrigins(workplace, git);

  const database = outside.database(setupNotices);
  const reader = new GuardedDraftReader(new SqliteDraftReader(database), stashNotices);
  const marker = new LastKnownChangeMarker(new SqliteChangeMarker(database));

  const autoRestore = new AutoRestoreSwitch(settings, workplace);
  const home = outside.environment.get("HOME");
  const indicator = new IndicatorStoreObserver(
    reader,
    scope,
    settings,
    autoRestore,
    new ViewIndicatorRows(),
    new OmpIndicatorSurface(current.get, outside.textCutter),
    marker,
    new OmpTicker(current.get),
    outside.clock,
  );
  const startIndicator = gate.guard(() => indicator.start());
  const storeObserver = { changed: gate.guard(() => indicator.changed()) };
  const writer = new NotifyingDraftWriter(new SqliteDraftWriter(database), storeObserver);

  const restore = new PromptDraftRestore(
    scope,
    prompt,
    new OmpPromptInsertion(current.get),
    reader,
    writer,
    stashNotices,
  );
  const admission = new StashAdmission(new LabelChipDetector(CHIP_GLYPHS), MAX_DRAFT_CHARACTERS);
  const promptStash = new AdmittedPromptStash(prompt, origins, admission, writer, stashNotices);
  const guarded = (action: KeyAction): KeyAction => ({ run: gate.guard(() => action.run()) });
  const stash = guarded(new StashKeyAction(prompt, promptStash, restore, stashNotices));
  const stashCopy = guarded(new StashCopyKeyAction(prompt, promptStash, stashNotices));
  const swap = guarded(new SwapKeyAction(prompt, promptStash, restore, stashNotices));
  const mentions = new OmpDraftMentionProvider(
    current.get,
    reader,
    scope,
    new SubsequenceDraftRanker(),
    writer,
    stashNotices,
    outside.clock,
    outside.textCutter,
    home,
  );
  const addMentions = gate.guard(async () => mentions.add());
  const previewMemory = new RunPreviewMemory();
  const openPicker = (place: Place) =>
    new OpenPickerModel(
      reader,
      new SubsequenceDraftRanker(),
      new SettingPickerKeys(settings),
      restore,
      writer,
      stashNotices,
      previewMemory,
      new SettingDraftEditors(outside.vimSetting, outside.vimEngines),
      admission,
      outside.clipboard,
      marker,
      outside.clock,
      home,
      place,
      settings.current().scope,
    );
  const pick = guarded(
    new PickKeyAction(
      places,
      settings,
      workplace,
      openPicker,
      new OmpPromptPicker<ExtensionRender>(
        current.get,
        outside.sheet,
        outside.keyboard,
        outside.textCutter,
        outside.glyphs,
        themes,
        () => new FollowingListWindow(),
        outside.markdown,
        outside.externalEditor,
        () => new FollowingTextWindow(),
        new OmpTicker(current.get),
      ),
    ),
  );
  const registration = new KeyRegistration(
    settings,
    new OmpKeyBinder((key, options) => omp.registerShortcut(key, options), current.remember),
    new OmpKeyConflicts(omp),
    { stash, pick, stashCopy, swap },
    setupNotices,
  );
  const accepted = new AutoRestore(autoRestore, prompt, restore);
  const afterMessage = gate.guard((message: AcceptedMessage) => accepted.afterMessage(message));
  const command = new StashCommand(
    autoRestore,
    storeObserver,
    settings,
    reader,
    scope,
    outside.stashPath,
    new EnglishCommandNotices(notifier),
  );

  await settings.load(outside.startupFolder);
  registration.register();

  omp.on(
    "session_start",
    current.tracking(async (_event, ctx) => {
      notifier.release();
      await settings.load(ctx.cwd);
      registration.warnOfConflicts();
      await startIndicator();
      await addMentions();
    }),
  );
  const changeSession = current.tracking(async (_event, ctx: ExtensionContext) => {
    autoRestore.enterSession();
    await settings.load(ctx.cwd);
    await startIndicator();
  });
  omp.on("session_switch", changeSession);
  omp.on("session_branch", changeSession);
  omp.on(
    "message_start",
    current.tracking((event) => afterMessage(acceptedMessageOf(event))),
  );
  omp.registerCommand("stash", {
    description: "Show the prompt stash, or toggle auto-restore with /stash auto",
    handler: current.tracking((args: string) => command.run(args)),
  });
}
