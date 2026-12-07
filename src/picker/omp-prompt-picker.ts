import type { ExtensionRender, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import type { PickerKey } from "./picker.ts";
import type { PickerModel } from "./picker-model.ts";
import { pickerSheetOf, type PickerSheet } from "./picker-sheet.ts";
import type { PickerView } from "./picker-view.ts";
import type { TextCutter } from "./text-cutter.ts";

export type InputKeys = (data: string) => PickerKey[];
export type MountedSheet<Render> = { render: Render; redraw(): void };
type PickerWidget<Render> = (host: Pick<ExtensionUiHost, "size">) => Render;
type PromptContext<Render> = {
  ui: {
    setWidget(key: string, content: PickerWidget<Render> | undefined, options?: { placement: "belowEditor" }): void;
    onTerminalInput(handler: (data: string) => { consume: true }): () => void;
  };
};

const WIDGET_KEY = "omp-stash-picker";
const UNDER_THE_PROMPT = { placement: "belowEditor" } as const;
const KEPT_FROM_OMP = { consume: true } as const;

export class OmpPromptPicker<Render = ExtensionRender> implements PickerView {
  constructor(
    private readonly context: () => PromptContext<Render>,
    private readonly keysIn: InputKeys,
    private readonly sheet: (look: () => PickerSheet) => MountedSheet<Render>,
    private readonly cutter: TextCutter,
  ) {}

  show(model: PickerModel): Promise<void> {
    const { ui } = this.context();
    const { promise, resolve } = Promise.withResolvers<void>();
    let redraw = (): void => {};
    ui.setWidget(
      WIDGET_KEY,
      (host) => {
        const look = () => pickerSheetOf(model.snapshot(), model.hints(), host.size().columns, this.cutter);
        const mounted = this.sheet(look);
        redraw = mounted.redraw;
        return mounted.render;
      },
      UNDER_THE_PROMPT,
    );
    const giveInputBack = ui.onTerminalInput((data) => {
      const keys = this.keysIn(data);
      if (keys.some((key) => model.press(key) === "closed")) {
        giveInputBack();
        ui.setWidget(WIDGET_KEY, undefined);
        resolve();
      } else if (keys.length > 0) redraw();
      return KEPT_FROM_OMP;
    });
    return promise;
  }
}
