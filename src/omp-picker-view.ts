import type { PickerModel } from "./picker-model.ts";
import type { ExtensionRender, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";

type PickerKeyEvent = { id: string; text?: string };
type PickerCanvas = { paint(width: number): readonly string[]; onKey(key: PickerKeyEvent): boolean };
type PickerFactory<Render> = (
  host: Pick<ExtensionUiHost, "requestRender">,
  theme: unknown,
  keybindings: unknown,
  done: (result: void) => void,
) => Render;

type PickerContext<Render> = {
  ui: { custom(factory: PickerFactory<Render>, options: { overlay: true }): Promise<void> };
};

const HEADING = "omp-stash";

export class OmpPickerView<Render = ExtensionRender> {
  constructor(
    private readonly context: () => PickerContext<Render>,
    private readonly canvas: (props: PickerCanvas) => Render,
  ) {}

  show(model: PickerModel): Promise<void> {
    return this.context().ui.custom(
      (_host, _theme, _keybindings, _done) =>
        this.canvas({
          paint: () => {
            const snapshot = model.snapshot();
            return [`${HEADING} · ${snapshot.scope} · ${snapshot.query}`];
          },
          onKey: (key) => {
            model.press({ id: key.id, printable: key.text });
            return true;
          },
        }),
      { overlay: true },
    );
  }
}
