import { rawBackspaceIsCtrl } from "@oh-my-pi/pi-tui/driver/caps/env";
import { InputDecoder } from "@oh-my-pi/pi-tui/driver/input/decoder";
import type { InputKeys } from "./omp-prompt-picker.ts";

type InputEvent = Parameters<ConstructorParameters<typeof InputDecoder>[0]["input"]>[0];

const KEY_RELEASE = "release";
const PASTE = "paste";
const LINE_BREAK = /\s*[\r\n]+\s*/g;

export function ompInputKeysIn(variables: Record<string, string | undefined>): InputKeys {
  const backspaceIsCtrl = rawBackspaceIsCtrl(variables);
  return (data) =>
    eventsIn(data, backspaceIsCtrl).flatMap((event) => {
      if (event.type === "paste") return [{ id: PASTE, printable: event.paste.text.replace(LINE_BREAK, " ") }];
      if (event.type !== "key" || event.key.kind === KEY_RELEASE) return [];
      return [{ id: event.key.id, printable: event.key.text }];
    });
}

function eventsIn(data: string, backspaceIsCtrl: boolean): InputEvent[] {
  const events: InputEvent[] = [];
  const decoder = new InputDecoder({ input: (event) => events.push(event), reply: () => {} }, { backspaceIsCtrl });
  decoder.process(data);
  decoder.flush();
  decoder.clear();
  return events;
}
