import type { ExtensionAPI, ExtensionContext, ExtensionRender } from "@oh-my-pi/pi-coding-agent";
import { AutoRestore } from "./auto-restore.ts";
import { CheckpointingDatabase } from "./checkpointing-database.ts";
import type { Clock } from "./clock.ts";
import { CurrentContext } from "./current-context.ts";
import type { DatabaseOpener } from "./database-opener.ts";
import { BufferedPendingDeletes } from "./buffered-pending-deletes.ts";
import { DetectedOrigins } from "./detected-origins.ts";
import { DraftPickerList } from "./draft-picker-list.ts";
import { DraftPickerSessions } from "./draft-picker-sessions.ts";
import { EnglishCommandNotices } from "./english-command-notices.ts";
import { EnglishSetupNotices } from "./english-setup-notices.ts";
import { EnglishStashNotices } from "./english-stash-notices.ts";
import type { Environment } from "./environment.ts";
import type { FileIdentity } from "./file-identity.ts";
import { FixedPickerKeys } from "./fixed-picker-keys.ts";
import { GitProjectDetector } from "./git-project-detector.ts";
import { GuardedDraftReader } from "./guarded-draft-reader.ts";
import { GuardedKeyAction } from "./guarded-key-action.ts";
import { HeldNotifier } from "./held-notifier.ts";
import { HomePathLabel } from "./home-path-label.ts";
import { IndicatorStoreObserver } from "./indicator-store-observer.ts";
import { KeyRegistration } from "./key-registration.ts";
import { KeyedOnceGuard } from "./keyed-once-guard.ts";
import { LabelChipDetector } from "./label-chip-detector.ts";
import { LastKnownChangeMarker } from "./last-known-change-marker.ts";
import { NotifyingDraftWriter } from "./notifying-draft-writer.ts";
import { OmpCommandRunner } from "./omp-command-runner.ts";
import { OmpIndicatorSurface } from "./omp-indicator-surface.ts";
import { OmpKeyBinder } from "./omp-key-binder.ts";
import { OmpKeyConflicts } from "./omp-key-conflicts.ts";
import { OmpNotifier } from "./omp-notifier.ts";
import { OmpPickerView, type PickerCanvas } from "./omp-picker-view.ts";
import { OmpPluginSettingsStore } from "./omp-plugin-settings-store.ts";
import { OmpPrompt } from "./omp-prompt.ts";
import { OmpPromptInsertion } from "./omp-prompt-insertion.ts";
import { OmpSessionKind } from "./omp-session-kind.ts";
import { ValidatedSettings } from "./validated-settings.ts";
import { OmpTicker } from "./omp-ticker.ts";
import { OmpWorkplace } from "./omp-workplace.ts";
import { OpenPickerModel } from "./open-picker-model.ts";
import { PickKeyAction } from "./pick-key-action.ts";
import { PlaceScopeFilters } from "./place-scope-filters.ts";
import { ProjectContextLabel } from "./project-context-label.ts";
import { ProjectCurrentPlace } from "./project-current-place.ts";
import { PromptRestorer } from "./prompt-restorer.ts";
import type { RealPaths } from "./real-paths.ts";
import { RelativeAge } from "./relative-age.ts";
import { ReopeningDatabase } from "./reopening-database.ts";
import { ScopedNewestRestore } from "./scoped-newest-restore.ts";
import { AutoRestoreSwitch } from "./auto-restore-switch.ts";
import { SettingCurrentScope } from "./setting-current-scope.ts";
import type { SetupNotices } from "./setup-notices.ts";
import { SqliteChangeMarker } from "./sqlite-change-marker.ts";
import { SqliteDraftReader } from "./sqlite-draft-reader.ts";
import { SqliteDraftWriter } from "./sqlite-draft-writer.ts";
import { StashAdmission } from "./stash-admission.ts";
import { StashCommand } from "./stash-command.ts";
import {
  CHECKPOINT_EVERY_WRITES,
  CHIP_GLYPHS,
  GIT_TIMEOUT_MS,
  MAX_DRAFT_CHARACTERS,
  PROJECT_CACHE_MS,
} from "./stash-constants.ts";
import { StashKeyAction } from "./stash-key-action.ts";
import { StoreChangePoller } from "./store-change-poller.ts";
import type { StashPath } from "./stash-path.ts";
import { SubsequenceDraftRanker } from "./subsequence-draft-ranker.ts";
import type { TextCutter } from "./text-cutter.ts";
import { ViewIndicatorRows } from "./view-indicator-rows.ts";
import { WarnOnceSetupNotices } from "./warn-once-setup-notices.ts";
import { WarnOnceStashNotices } from "./warn-once-stash-notices.ts";
import { CachedProjectDetector } from "./cached-project-detector.ts";

type Omp = Pick<ExtensionAPI, "on" | "exec" | "registerShortcut" | "registerCommand" | "getShortcutConflict">;

export type Outside = {
  omp: Omp;
  startupFolder: string;
  environment: Environment;
  clock: Clock;
  realPaths: RealPaths;
  stashPath: StashPath;
  pluginSettings: (plugin: string, cwd: string) => Promise<Record<string, unknown>>;
  databaseOpener: (notices: SetupNotices) => DatabaseOpener;
  fileIdentity: FileIdentity;
  canvas: (props: PickerCanvas) => ExtensionRender;
  textCutter: TextCutter;
};

export async function ompStashWith(outside: Outside): Promise<void> {
  const { omp } = outside;
  const current = new CurrentContext<ExtensionContext>();
  const notifier = new HeldNotifier(new OmpNotifier(current.get));
  const stashNotices = new WarnOnceStashNotices(
    new EnglishStashNotices(notifier, MAX_DRAFT_CHARACTERS),
    new KeyedOnceGuard(),
  );
  const setupNotices = new WarnOnceSetupNotices(new EnglishSetupNotices(notifier), new KeyedOnceGuard());
  const settings = new ValidatedSettings(new OmpPluginSettingsStore(outside.pluginSettings), setupNotices);
  const session = new OmpSessionKind(current.get);
  const prompt = new OmpPrompt(current.get);
  const workplace = new OmpWorkplace(current.get, outside.environment, outside.realPaths);

  const git = new GitProjectDetector(
    new OmpCommandRunner((command, args, options) => omp.exec(command, args, options)),
    GIT_TIMEOUT_MS,
  );
  const places = new ProjectCurrentPlace(workplace, new CachedProjectDetector(git, outside.clock, PROJECT_CACHE_MS));
  const filters = new PlaceScopeFilters();
  const scope = new SettingCurrentScope(settings, places, filters);
  const origins = new DetectedOrigins(workplace, git);

  const database = new CheckpointingDatabase(
    new ReopeningDatabase(outside.databaseOpener(setupNotices), outside.fileIdentity),
    CHECKPOINT_EVERY_WRITES,
  );
  const reader = new GuardedDraftReader(new SqliteDraftReader(database), stashNotices);
  const marker = new LastKnownChangeMarker(new SqliteChangeMarker(database));

  const autoRestore = new AutoRestoreSwitch(settings);
  const age = new RelativeAge(outside.clock);
  const labels = new ProjectContextLabel(new HomePathLabel(outside.environment));
  const indicator = new IndicatorStoreObserver(
    reader,
    scope,
    settings,
    autoRestore,
    new ViewIndicatorRows(age),
    new OmpIndicatorSurface(current.get, outside.textCutter),
    session,
  );
  const poller = new StoreChangePoller(marker, scope, indicator, new OmpTicker(current.get), session);
  const writer = new NotifyingDraftWriter(new SqliteDraftWriter(database), indicator);

  const restorer = new PromptRestorer(prompt, new OmpPromptInsertion(current.get));
  const newest = new ScopedNewestRestore(scope, prompt, reader, writer, stashNotices);
  const admission = new StashAdmission(new LabelChipDetector(CHIP_GLYPHS), MAX_DRAFT_CHARACTERS);
  const stash = new GuardedKeyAction(
    new StashKeyAction(prompt, origins, admission, writer, newest, stashNotices),
    session,
  );
  const sessions = new DraftPickerSessions(
    () => new BufferedPendingDeletes(),
    (deletes, place, pickerScope) =>
      new DraftPickerList(reader, new SubsequenceDraftRanker(), filters, deletes, age, labels, place, pickerScope),
    (list, deletes) => new OpenPickerModel(list, deletes, new FixedPickerKeys(), restorer, writer, stashNotices),
  );
  const pick = new GuardedKeyAction(
    new PickKeyAction(places, settings, sessions, new OmpPickerView(current.get, outside.canvas, outside.textCutter)),
    session,
  );
  const registration = new KeyRegistration(
    settings,
    new OmpKeyBinder((key, options) => omp.registerShortcut(key, options), current.remember),
    new OmpKeyConflicts(omp),
    stash,
    pick,
    setupNotices,
  );
  const accepted = new AutoRestore(autoRestore, prompt, newest, session);
  const command = new StashCommand(
    autoRestore,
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
      await poller.start();
    }),
  );
  const restartIndicator = current.tracking(async (_event, ctx: ExtensionContext) => {
    await settings.load(ctx.cwd);
    await poller.start();
  });
  omp.on("session_switch", restartIndicator);
  omp.on("session_branch", restartIndicator);
  omp.on(
    "message_start",
    current.tracking((event, ctx) =>
      accepted.afterMessage({
        role: event.message.role,
        fromAgent: "attribution" in event.message && event.message.attribution === "agent",
        mainAgent: ctx.agent.kind === "main",
      }),
    ),
  );
  omp.registerCommand("stash", {
    description: "Show the prompt stash, or toggle auto-restore with /stash auto",
    handler: current.tracking((args: string) => command.run(args)),
  });
}
