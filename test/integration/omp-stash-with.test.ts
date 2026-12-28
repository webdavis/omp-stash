import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../src/picker/measured-text-cutter.ts";
import { GlyphsStub } from "../helpers/glyphs-stub.ts";
import { MarkdownSpy } from "../helpers/markdown-spy.ts";
import { ompStashWith, type Outside } from "../../src/omp-stash-with.ts";
import { ProcessEnvironment } from "../../src/place/process-environment.ts";
import { UserVersionSchema } from "../../src/database/user-version-schema.ts";
import { ClockStub } from "../helpers/clock-stub.ts";
import { memoryDatabase } from "../helpers/memory-database.ts";
import { OmpSpy } from "../helpers/omp-spy.ts";
import { RealPathsSpy } from "../helpers/real-paths-spy.ts";
import { StashPathStub } from "../helpers/stash-path-stub.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";
import { ClipboardSpy } from "../helpers/clipboard-spy.ts";
import { ExternalEditorSpy } from "../helpers/external-editor-spy.ts";
import { VimEngineSpy } from "../helpers/vim-engine-spy.ts";
import { VimSettingStub } from "../helpers/vim-setting-stub.ts";
import { OmpAutocompleteSpy } from "../helpers/omp-autocomplete-spy.ts";
import { ThemeFilesSpy, type ThemeFile } from "../helpers/theme-files-spy.ts";
import { PLUM } from "../../src/theme/palette.ts";

const STASH_KEY = "ctrl+alt+s";
const PICK_KEY = "ctrl+alt+p";
const STASH_COPY_KEY = "ctrl+alt+y";
const SWAP_KEY = "ctrl+alt+x";

test("a draft stashed with the stash key comes back with the stash key", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();

  await omp.press(STASH_KEY);
  await omp.press(STASH_KEY);

  expect(omp.promptText).toBe("half a thought");
});

test("the stash-a-copy key stashes the prompt and leaves it in place", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();

  await omp.press(STASH_COPY_KEY);

  expect(omp.promptText).toBe("half a thought");
  expect(omp.indicatorLines()[1]).toBe("▌ 1 now half a thought");
});

test("the swap key stashes the prompt and brings back the draft that was newest", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "one";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.promptText = "two";

  await omp.press(SWAP_KEY);

  expect(omp.promptText).toBe("one");
  expect(omp.indicatorLines()[1]).toBe("▌ 1 now two");
});

test("the indicator shows while a draft is stashed", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();

  await omp.press(STASH_KEY);

  expect(omp.indicatorLines()).toEqual([
    "▌ stash 1 · ctrl+alt+s stash · ctrl+alt+p pick",
    "▌ 1 now half a thought",
    "",
  ]);
});

test("the indicator goes away when the stack is empty", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();

  await omp.press(STASH_KEY);
  await omp.press(STASH_KEY);

  expect(omp.widget).toBeUndefined();
});

test("the stash key does nothing in a subagent session", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession("sub");

  await omp.press(STASH_KEY, "sub");

  expect(omp.promptText).toBe("half a thought");
});

test("the pick key does nothing in a subagent session", async () => {
  const { omp } = await makeSUT();
  await omp.startSession("sub");

  await omp.press(PICK_KEY, "sub");

  expect(omp.picker).toBeUndefined();
});

test("a subagent session adds no drafts to omp's popup", async () => {
  const { omp } = await makeSUT();

  await omp.startSession("sub");

  expect(omp.autocompleteFactories).toEqual([]);
});

test("an accepted prompt in a subagent session brings no draft back", async () => {
  const { omp } = await makeSUT({ settings: { autoRestore: true } });
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.fire("message_start", { message: { role: "user" } }, "sub");

  expect(omp.promptText).toBe("");
});

test("the indicator is not drawn or polled when a subagent session starts", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.widget = undefined;

  await omp.startSession("sub");

  expect(omp.widget).toBeUndefined();
  expect(omp.tickers).toBe(1);
});

test("a store change while a subagent session is current draws nothing", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "first thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.promptText = "second thought";
  await omp.press(STASH_KEY);
  await omp.press(PICK_KEY);
  await omp.fire("message_start", { message: { role: "user" } }, "sub");
  omp.widget = undefined;

  omp.picker?.onKey({ id: "ctrl+x" });
  omp.picker?.onKey({ id: "escape" });
  await Bun.sleep(0);

  expect(omp.widget).toBeUndefined();
});

test("a rejected setting found at startup is warned once the session starts", async () => {
  const { omp } = await makeSUT({ settings: { view: "grid" } });

  await omp.startSession();

  expect(omp.notices).toEqual(['warning omp-stash: view "grid" is not allowed, using list']);
});

test("@st: in omp's popup offers a stashed draft, puts it in the prompt and takes it out of the stash", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  await omp.startSession();

  const popup = omp.autocompleteFactories.map((factory) => factory(new OmpAutocompleteSpy()));
  const offered = (await popup[0]!.getSuggestions(["say @st:half"], 0, 12))!;
  const applied = popup[0]!.applyCompletion(["say @st:half"], 0, 12, offered.items[0]!, offered.prefix);
  const after = await popup[0]!.getSuggestions(["say @st:"], 0, 8);

  expect(popup).toHaveLength(1);
  expect(offered.items.map((item) => item.label)).toEqual(["half a thought"]);
  expect(applied.lines).toEqual(["say half a thought"]);
  expect(after?.items).toEqual([]);
});

test("the pick key opens the picker on the stashed drafts and enter brings one back", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.press(PICK_KEY);
  const shown = omp.pickerShown();
  omp.picker?.onKey({ id: "enter" });

  expect(shown).toMatchObject({ scope: "path", selected: 0 });
  expect(shown.rows).toContain("▌ half a thought  now  /work");
  expect(omp.promptText).toBe("half a thought");
});

test("a picker restore tells once when the chosen draft and a deleted draft both changed in the stash", async () => {
  const { omp, memory } = await makeSUT();
  omp.promptText = "first thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.promptText = "second thought";
  await omp.press(STASH_KEY);
  await omp.press(PICK_KEY);
  omp.picker?.onKey({ id: "ctrl+x" });
  omp.picker?.onKey({ id: "down" });
  memory.run("DELETE FROM drafts");

  omp.picker?.onKey({ id: "enter" });

  expect(omp.notices).toEqual(["info omp-stash: the draft changed or was removed in the stash since you saw it"]);
});

test("a draft edited in the picker with alt+e and saved with ctrl+s is changed in the stash", async () => {
  const { omp, memory } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  await omp.press(PICK_KEY);

  omp.picker?.onKey({ id: "alt+e" });
  omp.picker?.onKey({ id: "paste", printable: ", finished", pasted: ", finished" });
  omp.picker?.onKey({ id: "ctrl+s" });

  expect(memory.all("SELECT text FROM drafts")).toEqual([{ text: "half a thought, finished" }]);
});

test("the stash command reports the count, the scope, auto-restore and the database", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.run("stash");

  expect(omp.notices).toEqual(["info omp-stash: 1 stashed (path), auto-restore off, database /stash.db"]);
});

test("with auto-restore turned on by the stash command, the draft comes back after the next accepted prompt", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.run("stash", "auto");
  await omp.fire("message_start", { message: { role: "user" } });

  expect(omp.notices).toEqual(["info omp-stash: ✓ auto-restore on"]);
  expect(omp.promptText).toBe("half a thought");
});

test("a user message the agent sent does not bring the draft back", async () => {
  const { omp } = await makeSUT({ settings: { autoRestore: true } });
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.fire("message_start", { message: { role: "user", attribution: "agent" } });

  expect(omp.promptText).toBe("");
});

test("the indicator is drawn again after a session switch", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.widget = undefined;

  await omp.fire("session_switch", { type: "session_switch" });

  expect(omp.indicatorLines()).toContain("▌ 1 now half a thought");
});

test("the indicator is drawn again after a session branch", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  omp.widget = undefined;

  await omp.fire("session_branch", { type: "session_branch" });

  expect(omp.indicatorLines()).toContain("▌ 1 now half a thought");
});

test("auto-restore turned on by the stash command stays on when the same session is reloaded", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  await omp.run("stash", "auto");

  await omp.fire("session_switch", { type: "session_switch", reason: "resume" });
  await omp.fire("message_start", { message: { role: "user" } });

  expect(omp.promptText).toBe("half a thought");
});

test("auto-restore turned on by the stash command is off again in a new session", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  await omp.run("stash", "auto");
  omp.sessionId = "session-2";

  await omp.fire("session_switch", { type: "session_switch", reason: "new" });
  await omp.fire("message_start", { message: { role: "user" } });

  expect(omp.promptText).toBe("");
});

test("the indicator summary shows auto-restore turned on by the stash command at once", async () => {
  const { omp } = await makeSUT({ settings: { view: "summary" } });
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);

  await omp.run("stash", "auto");

  expect(omp.indicatorLines()[0]).toEndWith("auto on");
});

test("the picker shows its short key row under the drafts, and all keys after ctrl+/", async () => {
  const { omp } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  await omp.press(PICK_KEY);
  const short = omp.pickerShown().rows.at(-1);

  omp.picker?.onKey({ id: "ctrl+/" });

  expect(short).toBe("enter insert     alt-p preview     esc close     ctrl-/ all keys");
  expect(omp.pickerShown().rows.at(-1)).toBe("ctrl-/ fewer keys");
});

test("a picker key set in the settings works in the picker", async () => {
  const { omp } = await makeSUT({ settings: { pickerScopeKeys: "tab" } });
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  await omp.press(PICK_KEY);

  omp.picker?.onKey({ id: "tab" });

  expect(omp.pickerShown().scope).toBe("project");
});

test("ctrl+y in the picker copies the chosen draft to the clipboard", async () => {
  const { omp, clipboard } = await makeSUT();
  omp.promptText = "half a thought";
  await omp.startSession();
  await omp.press(STASH_KEY);
  await omp.press(PICK_KEY);

  omp.picker?.onKey({ id: "ctrl+y" });

  expect(clipboard.copies).toEqual(["half a thought"]);
});

test("the picker opens at the scope setting", async () => {
  const { omp } = await makeSUT({ settings: { scope: "project" } });
  await omp.startSession();

  await omp.press(PICK_KEY);

  expect(omp.pickerShown().scope).toBe("project");
});

test("the picker opens under the prompt, which stays in view", async () => {
  const { omp } = await makeSUT();
  await omp.startSession();

  await omp.press(PICK_KEY);

  expect(omp.pickerPlacement).toBe("belowEditor");
});

test("the picker paints in the theme file that the settings name", async () => {
  const { omp } = await makeSUT({
    settings: { theme: "mine" },
    themes: { "/agent/omp-stash/themes/mine.json": { text: `{"colors":{"tabOn":"#aa3355"}}`, modified: 1 } },
  });
  await omp.startSession();

  await omp.press(PICK_KEY);

  expect(omp.pickerPalette()).toEqual({ ...PLUM, tabOn: "#aa3355" });
});

async function makeSUT({
  settings = {},
  themes = {},
}: { settings?: Record<string, unknown>; themes?: Record<string, ThemeFile> } = {}) {
  const omp = new OmpSpy();
  const { database: memory } = memoryDatabase(new UserVersionSchema());
  const outside: Outside = {
    omp,
    startupFolder: "/work",
    environment: new ProcessEnvironment({ PI_CODING_AGENT_DIR: "/agent" }),
    clock: new ClockStub(new Date(0)),
    realPaths: new RealPathsSpy((path) => path),
    stashPath: new StashPathStub("/stash.db"),
    pluginSettings: async () => settings,
    database: () => memory,
    sheet: omp.sheet,
    keyboard: omp.keyboard,
    textCutter: new MeasuredTextCutter(Bun.stringWidth),
    glyphs: new GlyphsStub(),
    markdown: new MarkdownSpy(),
    vimSetting: new VimSettingStub(false),
    vimEngines: new VimEngineSpy().engines,
    externalEditor: new ExternalEditorSpy(),
    clipboard: new ClipboardSpy(),
    themeFiles: new ThemeFilesSpy(themes),
  };
  await ompStashWith(outside);
  trackForMemoryLeaks(omp, "OmpSpy");
  return { omp, memory, clipboard: outside.clipboard as ClipboardSpy };
}
