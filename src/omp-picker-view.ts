import type { ExtensionRender, ExtensionUiHost } from "@oh-my-pi/pi-coding-agent";
import { cutToWidth } from "./cut-to-width.ts";
import type { PickerModel } from "./picker-model.ts";
import type { PickerView } from "./picker-view.ts";
import type { PickerSnapshot } from "./picker.ts";

type PickerKeyEvent = { id: string; text?: string; kind?: "press" | "repeat" | "release" };
export type PickerCanvas = { paint(width: number): readonly string[]; onKey(key: PickerKeyEvent): boolean };
type PickerFactory<Render> = (
  host: Pick<ExtensionUiHost, "requestRender">,
  theme: unknown,
  keybindings: unknown,
  done: (result: void) => void,
) => Render;

type PickerContext<Render> = {
  ui: { custom(factory: PickerFactory<Render>, options: { overlay: true }): Promise<void> };
};

const KEY_RELEASE = "release";
const HEADING = "omp-stash";
const SEPARATOR = " · ";
const SELECTED_MARKER = "›";
const IDLE_MARKER = " ";

function firstLineOf(text: string): string {
  return text.split("\n")[0] ?? "";
}

function linesOf(snapshot: PickerSnapshot): string[] {
  const filter = [HEADING, snapshot.scope, snapshot.query].join(SEPARATOR);
  const rows = snapshot.rows.map((row) => {
    const marker = row.selected ? SELECTED_MARKER : IDLE_MARKER;
    return `${marker} ${firstLineOf(row.text)}${SEPARATOR}${row.age}${SEPARATOR}${row.context}`;
  });
  return [filter, ...(snapshot.empty ? [snapshot.empty] : rows)];
}

export class OmpPickerView<Render = ExtensionRender> implements PickerView {
  constructor(
    private readonly context: () => PickerContext<Render>,
    private readonly canvas: (props: PickerCanvas) => Render,
  ) {}

  show(model: PickerModel): Promise<void> {
    return this.context().ui.custom(
      (host, _theme, _keybindings, done) =>
        this.canvas({
          paint: (width) => linesOf(model.snapshot()).map((line) => cutToWidth(line, width)),
          onKey: (key) => {
            if (key.kind === KEY_RELEASE) return true;
            if (model.press({ id: key.id, printable: key.text }) === "closed") done();
            host.requestRender();
            return true;
          },
        }),
      { overlay: true },
    );
  }
}
