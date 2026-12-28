import { expect, test } from "bun:test";
import { FollowingListWindow } from "../../../src/picker/following-list-window.ts";
import { FollowingTextWindow } from "../../../src/picker/following-text-window.ts";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { OmpPromptPicker } from "../../../src/picker/omp-prompt-picker.ts";
import type { PickerSnapshot } from "../../../src/picker/picker.ts";
import type { Span } from "../../../src/picker/span.ts";
import { OMP, PLUM } from "../../../src/theme/palette.ts";
import { ExternalEditorSpy } from "../../helpers/external-editor-spy.ts";
import { GlyphsStub } from "../../helpers/glyphs-stub.ts";
import { MarkdownSpy } from "../../helpers/markdown-spy.ts";
import { OmpPromptSpy } from "../../helpers/omp-prompt-spy.ts";
import { PickerModelSpy } from "../../helpers/picker-model-spy.ts";
import { TickerSpy } from "../../helpers/ticker-spy.ts";
import { ThemesStub } from "../../helpers/themes-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

const EMPTY: PickerSnapshot = {
  scope: "path",
  scopes: [
    { scope: "path", count: 0 },
    { scope: "project", count: 0 },
    { scope: "all", count: 0 },
  ],
  total: 0,
  scoped: [],
  help: false,
  query: "",
  cursor: 0,
  rows: [],
};

test("show draws the model's snapshot and key hints as a picker sheet under the prompt", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { ...EMPTY, scope: "project" };
  model.shownHints = [{ key: "enter", does: "insert", compact: true }];

  void sut.show(model);

  const sheet = omp.drawn()();
  expect(omp.messages).toContain("setWidget omp-stash-picker belowEditor");
  expect(sheet).toMatchObject({ title: "stash", term: { look: "omp-stash" } });
  expect(texts(sheet.term.stash.rows)).toContainEqual(expect.stringContaining("enter insert"));
});

test("the drawn picker sheet follows the terminal's width", () => {
  const { sut, omp, model } = makeSUT();
  const draft = { text: "a draft ".repeat(20), age: "2h", place: "proj" };
  model.shown = { ...EMPTY, rows: [{ ...draft, selected: false, hits: [] }], scoped: [draft] };
  void sut.show(model);
  const look = omp.drawn();
  omp.columns = 60;

  const { width } = look().term.stash;

  expect(width).toBe(60);
});

test("every drawing of one showing scrolls the list with the same window", () => {
  const { sut, omp, model, windows } = makeSUT();
  void sut.show(model);
  omp.mount();

  omp.press("down down");

  expect(windows.made).toBe(1);
});

test("every drawing of one showing scrolls the edited text with the same window", () => {
  const { sut, omp, model, windows } = makeSUT();
  void sut.show(model);
  omp.mount();

  omp.press("a b");

  expect(windows.text).toBe(1);
});

test("each drawing tells the model how far the preview can scroll", () => {
  const { sut, omp, model } = makeSUT();
  const text = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`).join("\n");
  model.shown = {
    ...EMPTY,
    rows: [{ text, age: "2h", place: "proj", selected: true, hits: [] }],
    preview: { text, hits: [], age: "2h", place: "proj", path: "~/proj", time: "today 09:00", scroll: 0, raw: true },
  };
  void sut.show(model);

  omp.drawn()();

  expect(model.messages).toEqual([`previewLimit ${30 - 8}`]);
});

test("each key omp hands the picker reaches the model", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);

  omp.press("a down");

  expect(model.messages).toEqual(["press a a", "press down undefined"]);
});

test("the picker holds the keyboard beside the prompt while it shows", () => {
  const { sut, omp, model } = makeSUT();

  void sut.show(model);

  expect(omp.messages).toContain("custom overlay true mouse click");
});

test("a key shows the model's new state in the mounted picker", () => {
  const { sut, omp, model } = makeSUT();
  void sut.show(model);
  omp.mount();
  model.shown = { ...EMPTY, scope: "all" };

  omp.press("ctrl+space");

  expect(omp.painted?.term.stash.rows.flat()).toContainEqual({ t: " Everywhere 0 ", s: "tabOnText bg:tabOn" });
});

test("the picker leaves and gives the keyboard back when the model closes", async () => {
  const { sut, omp, model } = makeSUT();
  model.answer = "closed";
  const shown = sut.show(model);

  omp.press("escape");
  await shown;

  expect(omp.messages.slice(2)).toEqual(["keyboard released", "setWidget omp-stash-picker removed"]);
});

test("the picker leaves when omp cannot give it the keyboard", async () => {
  const { sut, omp, model } = makeSUT();
  omp.keyboardRefusal = new Error("no overlay");

  const shown = sut.show(model);

  await expect(shown).rejects.toThrow("no overlay");
  expect(omp.messages.at(-1)).toBe("setWidget omp-stash-picker removed");
});

test("show resolves when the model closes", async () => {
  const { sut, omp, model } = makeSUT();
  model.answer = "closed";
  const shown = sut.show(model);
  const before = await Promise.race([shown.then(() => "resolved"), Promise.resolve("pending")]);

  omp.press("escape");

  expect(before).toBe("pending");
  await expect(shown).resolves.toBeUndefined();
});

test("a key the model answers with external hands its texts to the user's editor while omp is suspended, then redraws", async () => {
  const { sut, omp, model, editor } = makeSUT(["edited"]);
  model.answer = "external";
  model.handed = ["draft"];
  void sut.show(model);
  omp.mount();

  omp.press("ctrl+g");
  await Bun.sleep(0);

  expect(editor.messages).toEqual(['edit ["draft"]']);
  expect(omp.messages.slice(2)).toEqual(["suspend", "resume", "redraw"]);
  expect(model.messages.filter((message) => !message.startsWith("previewLimit"))).toEqual([
    "press ctrl+g undefined",
    "handoff",
    'returned ["edited"]',
  ]);
});

test("a press on the drawn picker tells the model what lies under the pointer", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { ...EMPTY, rows: [{ text: "a draft", age: "2h", place: "proj", selected: true, hits: [] }] };
  void sut.show(model);
  omp.mount();

  const taken = omp.point({ row: 4, col: 3, button: "left", action: "press" });

  expect(taken).toBe(true);
  expect(model.messages).toContain('point {"on":"row","index":0} left');
  expect(omp.messages.at(-1)).toBe("redraw");
});

test("a release, a move, or a press on no part of the picker reaches no model", () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { ...EMPTY, rows: [{ text: "a draft", age: "2h", place: "proj", selected: true, hits: [] }] };
  void sut.show(model);
  omp.mount();

  omp.point({ row: 4, col: 3, button: "left", action: "release" });
  omp.point({ row: 4, col: 3, button: "none", action: "move" });
  omp.point({ row: 0, col: 0, button: "left", action: "press" });

  expect(model.messages.filter((message) => message.startsWith("point"))).toEqual([]);
});

test("a press the model answers with closed gives the keyboard back", async () => {
  const { sut, omp, model } = makeSUT();
  model.shown = { ...EMPTY, rows: [{ text: "a draft", age: "2h", place: "proj", selected: true, hits: [] }] };
  model.answer = "closed";
  const shown = sut.show(model);
  omp.mount();

  omp.point({ row: 4, col: 3, button: "left", action: "press" });
  await shown;

  expect(omp.messages).toContain("keyboard released");
});

test("while it shows, the picker looks four times a second for a change the model finds, and redraws it", async () => {
  const { sut, omp, model, ticker } = makeSUT();
  const shown = sut.show(model);
  omp.mount();

  await ticker.fire();
  model.changed = true;
  await ticker.fire();
  model.answer = "closed";
  omp.press("escape");
  await shown;

  expect(ticker.messages).toEqual(["every 250", "stop"]);
  expect(omp.messages.filter((message) => message === "redraw")).toEqual(["redraw"]);
});

test("while it shows, the picker redraws in the theme's new colours when the theme changes", async () => {
  const { sut, omp, model, ticker, themes } = makeSUT();
  void sut.show(model);
  const look = omp.drawn();
  omp.mount();
  themes.current = OMP;
  themes.isChanged = true;

  await ticker.fire();

  expect(omp.messages.filter((message) => message === "redraw")).toEqual(["redraw"]);
  expect(look().term.palette).toEqual(OMP);
});

function texts(rows: Span[][]): string[] {
  return rows.map((row) => row.map((span) => span.t).join(""));
}

function makeSUT(edited: (string | undefined)[] = []) {
  const omp = new OmpPromptSpy();
  const editor = new ExternalEditorSpy(edited);
  const model = new PickerModelSpy();
  const ticker = new TickerSpy();
  const windows = { made: 0, text: 0 };
  const themes = new ThemesStub(PLUM);
  const sut = new OmpPromptPicker(
    omp.context,
    omp.sheet,
    omp.keyboard,
    new MeasuredTextCutter(Bun.stringWidth),
    new GlyphsStub(),
    themes,
    () => {
      windows.made++;
      return new FollowingListWindow();
    },
    new MarkdownSpy(),
    editor,
    () => {
      windows.text++;
      return new FollowingTextWindow();
    },
    ticker,
  );
  trackForMemoryLeaks(sut, "OmpPromptPicker");
  trackForMemoryLeaks(omp, "OmpPromptSpy");
  trackForMemoryLeaks(model, "PickerModelSpy");
  trackForMemoryLeaks(editor, "ExternalEditorSpy");
  trackForMemoryLeaks(ticker, "TickerSpy");
  trackForMemoryLeaks(themes, "ThemesStub");
  return { sut, omp, model, windows, editor, ticker, themes };
}
