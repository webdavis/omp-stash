import type { ExtensionRender, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import type { ExternalEditor, Suspend } from "./external-editor.ts";
import type { Glyphs } from "./glyphs.ts";
import type { ListWindow } from "./list-window.ts";
import type { Markdown } from "./markdown.ts";
import type { Themes } from "../theme/themes.ts";
import type { PickerKey } from "./picker.ts";
import type { PickerFrame } from "./picker-frame.ts";
import type { PickerAnswer, PickerModel } from "./picker-model.ts";
import { pickerSheetOf, type PickerSheet } from "./picker-sheet.ts";
import type { PickerView } from "./picker-view.ts";
import { targetAt, type PointerButton } from "./pointer.ts";
import type { TextCutter } from "./text-cutter.ts";
import type { TextWindow } from "./text-window.ts";
import type { Ticker } from "../clock/ticker.ts";

export type MountedSheet<Render> = { render: Render; redraw(): void };
export type SheetPointer = {
  row: number;
  col: number;
  button: PointerButton;
  action: "press" | "release" | "move" | "drag";
};
export type KeyboardView<Render> = (press: (key: PickerKey) => void) => Render;
type PickerWidget<Render> = (host: Pick<ExtensionUiHost, "size">) => Render;
type PromptContext<Render> = {
  ui: {
    setWidget(key: string, content: PickerWidget<Render> | undefined, options?: { placement: "belowEditor" }): void;
    custom(
      view: (host: { suspend: Suspend }, theme: unknown, keybindings: unknown, done: () => void) => Render,
      options: { overlay: true; mouse: "click" },
    ): Promise<void>;
  };
};

const WIDGET_KEY = "omp-stash-picker";
const UNDER_THE_PROMPT = { placement: "belowEditor" } as const;
const KEEPING_THE_PROMPT_IN_VIEW = { overlay: true, mouse: "click" } as const;
const LOOK_FOR_CHANGES_MS = 250;

export class OmpPromptPicker<Render = ExtensionRender> implements PickerView {
  constructor(
    private readonly context: () => PromptContext<Render>,
    private readonly sheet: (
      look: () => PickerSheet,
      pointed: (pointer: SheetPointer) => boolean,
    ) => MountedSheet<Render>,
    private readonly keyboard: KeyboardView<Render>,
    private readonly cutter: TextCutter,
    private readonly glyphs: Glyphs,
    private readonly themes: Themes,
    private readonly windows: () => ListWindow,
    private readonly markdown: Markdown,
    private readonly editor: ExternalEditor,
    private readonly textWindows: () => TextWindow,
    private readonly ticker: Ticker,
  ) {}

  async show(model: PickerModel): Promise<void> {
    const { ui } = this.context();
    const window = this.windows();
    const textWindow = this.textWindows();
    let redraw = (): void => {};
    let answered = (_answer: PickerAnswer): void => {};
    let frame: PickerFrame | undefined;
    ui.setWidget(
      WIDGET_KEY,
      (host) => {
        const look = () => {
          const sheet = pickerSheetOf(
            model.snapshot(),
            model.hints(),
            host.size(),
            this.cutter,
            this.glyphs,
            this.themes.palette(),
            window,
            this.markdown,
            textWindow,
          );
          frame = sheet.term.stash;
          model.previewLimit(frame.previewMax);
          return sheet;
        };
        const mounted = this.sheet(look, (pointer) => {
          const target =
            pointer.action === "press" && frame ? targetAt(frame.regions, pointer.row, pointer.col) : undefined;
          if (target) answered(model.point(target, pointer.button));
          return true;
        });
        redraw = mounted.redraw;
        return mounted.render;
      },
      UNDER_THE_PROMPT,
    );
    const stopLooking = this.ticker.every(LOOK_FOR_CHANGES_MS, () => {
      const stashChanged = model.refresh();
      if (this.themes.changed() || stashChanged) redraw();
    });
    try {
      await ui.custom((host, _theme, _keybindings, done) => {
        answered = (answer) => {
          if (answer === "closed") done();
          else if (answer === "external") void this.edit(model, host.suspend, () => redraw());
          else redraw();
        };
        return this.keyboard((key) => answered(model.press(key)));
      }, KEEPING_THE_PROMPT_IN_VIEW);
    } finally {
      stopLooking();
      ui.setWidget(WIDGET_KEY, undefined);
    }
  }

  private async edit(model: PickerModel, suspend: Suspend, redraw: () => void): Promise<void> {
    model.returned(await this.editor.edit(model.handoff(), suspend));
    redraw();
  }
}
