import type { ExtensionRender, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import type { Glyphs } from "./glyphs.ts";
import type { ListWindow } from "./list-window.ts";
import type { Markdown } from "./markdown.ts";
import type { Palette } from "../theme/palette.ts";
import type { PickerKey } from "./picker.ts";
import type { PickerModel } from "./picker-model.ts";
import { pickerSheetOf, type PickerSheet } from "./picker-sheet.ts";
import type { PickerView } from "./picker-view.ts";
import type { TextCutter } from "./text-cutter.ts";

export type MountedSheet<Render> = { render: Render; redraw(): void };
export type KeyboardView<Render> = (press: (key: PickerKey) => void) => Render;
type PickerWidget<Render> = (host: Pick<ExtensionUiHost, "size">) => Render;
type PromptContext<Render> = {
  ui: {
    setWidget(key: string, content: PickerWidget<Render> | undefined, options?: { placement: "belowEditor" }): void;
    custom(
      view: (host: unknown, theme: unknown, keybindings: unknown, done: () => void) => Render,
      options: { overlay: true },
    ): Promise<void>;
  };
};

const WIDGET_KEY = "omp-stash-picker";
const UNDER_THE_PROMPT = { placement: "belowEditor" } as const;
const KEEPING_THE_PROMPT_IN_VIEW = { overlay: true } as const;

export class OmpPromptPicker<Render = ExtensionRender> implements PickerView {
  constructor(
    private readonly context: () => PromptContext<Render>,
    private readonly sheet: (look: () => PickerSheet) => MountedSheet<Render>,
    private readonly keyboard: KeyboardView<Render>,
    private readonly cutter: TextCutter,
    private readonly glyphs: Glyphs,
    private readonly palette: Palette,
    private readonly windows: () => ListWindow,
    private readonly markdown: Markdown,
  ) {}

  async show(model: PickerModel): Promise<void> {
    const { ui } = this.context();
    const window = this.windows();
    let redraw = (): void => {};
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
            this.palette,
            window,
            this.markdown,
          );
          model.previewLimit(sheet.term.stash.previewMax);
          return sheet;
        };
        const mounted = this.sheet(look);
        redraw = mounted.redraw;
        return mounted.render;
      },
      UNDER_THE_PROMPT,
    );
    try {
      await ui.custom(
        (_host, _theme, _keybindings, done) =>
          this.keyboard((key) => (model.press(key) === "open" ? redraw() : done())),
        KEEPING_THE_PROMPT_IN_VIEW,
      );
    } finally {
      ui.setWidget(WIDGET_KEY, undefined);
    }
  }
}
