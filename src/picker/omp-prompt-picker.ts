import type { ExtensionRender, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import type { PickerKey } from "./picker.ts";
import type { PickerModel } from "./picker-model.ts";
import { pickerSheetOf, type PickerSheet } from "./picker-sheet.ts";
import type { PickerView } from "./picker-view.ts";
import type { TextCutter } from "./text-cutter.ts";

export type InputKeys = (data: string) => PickerKey[];
export type MountedSheet<Render> = { render: Render; redraw(): void };
export type KeyboardView<Render> = (press: (key: PickerKey) => void) => Render;
type PickerWidget<Render> = (host: Pick<ExtensionUiHost, "size">) => Render;
type PromptContext<Render> = {
  ui: {
    setWidget(key: string, content: PickerWidget<Render> | undefined, options?: { placement: "belowEditor" }): void;
    onTerminalInput(handler: (data: string) => { consume: true }): () => void;
    custom(
      view: (host: unknown, theme: unknown, keybindings: unknown, done: () => void) => Render,
      options: { overlay: true },
    ): Promise<void>;
  };
};

const WIDGET_KEY = "omp-stash-picker";
const UNDER_THE_PROMPT = { placement: "belowEditor" } as const;
const KEPT_FROM_OMP = { consume: true } as const;
const KEEPING_THE_PROMPT_IN_VIEW = { overlay: true } as const;

export class OmpPromptPicker<Render = ExtensionRender> implements PickerView {
  constructor(
    private readonly context: () => PromptContext<Render>,
    private readonly keysIn: InputKeys,
    private readonly sheet: (look: () => PickerSheet) => MountedSheet<Render>,
    private readonly keyboard: KeyboardView<Render>,
    private readonly cutter: TextCutter,
  ) {}

  show(model: PickerModel): Promise<void> {
    const { ui } = this.context();
    const { promise, resolve } = Promise.withResolvers<void>();
    let redraw = (): void => {};
    let giveKeyboardBack = (): void => {};
    ui.setWidget(
      WIDGET_KEY,
      (host) => {
        const look = () => pickerSheetOf(model.snapshot(), model.hints(), host.size(), this.cutter);
        const mounted = this.sheet(look);
        redraw = mounted.redraw;
        return mounted.render;
      },
      UNDER_THE_PROMPT,
    );
    const press = (keys: PickerKey[]): void => {
      if (keys.some((key) => model.press(key) === "closed")) {
        giveInputBack();
        giveKeyboardBack();
        ui.setWidget(WIDGET_KEY, undefined);
        resolve();
      } else if (keys.length > 0) redraw();
    };
    const giveInputBack = ui.onTerminalInput((data) => {
      press(this.keysIn(data));
      return KEPT_FROM_OMP;
    });
    void ui.custom((_host, _theme, _keybindings, done) => {
      giveKeyboardBack = done;
      return this.keyboard((key) => press([key]));
    }, KEEPING_THE_PROMPT_IN_VIEW);
    return promise;
  }
}
