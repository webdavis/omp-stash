import { expect, test } from "bun:test";
import { SettingPickerKeys } from "../../../src/picker/setting-picker-keys.ts";
import type { PickerKey } from "../../../src/picker/picker.ts";
import type { StashSettings } from "../../../src/settings/stash-settings.ts";
import { SettingsStub } from "../../helpers/settings-stub.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("up moves up", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "up" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "move", by: -1 });
});

test("down moves down", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "down" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "move", by: 1 });
});

test("ctrl+p moves up", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+p" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "move", by: -1 });
});

test("ctrl+n moves down", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+n" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "move", by: 1 });
});

test("tab selects the chosen draft", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "tab" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "mark" });
});

test("ctrl+space cycles the scope", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+space" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "cycle-scope" });
});

test("enter inserts", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "enter" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "insert" });
});

test("alt+i inserts and keeps the draft", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "alt+i" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "insert-keep" });
});

test("ctrl+y copies", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+y" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "copy" });
});

test("alt+up and alt+k prepend", () => {
  const { sut } = makeSUT();

  const commands = ["alt+up", "alt+k"].map((id) => sut.commandFor({ id }));

  expect(commands).toEqual([{ do: "prepend" }, { do: "prepend" }]);
});

test("alt+down and alt+j append", () => {
  const { sut } = makeSUT();

  const commands = ["alt+down", "alt+j"].map((id) => sut.commandFor({ id }));

  expect(commands).toEqual([{ do: "append" }, { do: "append" }]);
});

test("ctrl+x deletes", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+x" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "delete" });
});

test("ctrl+- undoes", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+-" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "undo" });
});

test("ctrl+_ undoes", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+_" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "undo" });
});

test("ctrl+shift+-, which is ctrl+_ in a terminal that reports the shift, undoes", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+shift+-" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "undo" });
});

test("ctrl+z, which suspends omp from the prompt, is ignored", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+z" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "ignore" });
});

test("escape closes", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "escape" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "close" });
});

test("ctrl+c closes", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+c" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "close" });
});

test("ctrl+/ shows or hides all keys", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+/" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "help" });
});

test("alt+p shows or hides the preview", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "alt+p" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "preview" });
});

test("alt+r switches the preview between drawn and raw text", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "alt+r" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "raw" });
});

test("alt+e edits the chosen draft", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "alt+e" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "edit-draft" });
});

test("ctrl+g opens the chosen draft in the user's editor", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+g" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "external" });
});

test("ctrl+s saves an edited draft", () => {
  const { sut } = makeSUT();

  const command = sut.editCommandFor({ id: "ctrl+s" });

  expect(command).toBe("save");
});

test("ctrl+c cancels an edit", () => {
  const { sut } = makeSUT();

  const command = sut.editCommandFor({ id: "ctrl+c" });

  expect(command).toBe("cancel");
});

test("ctrl+g opens an edit in the user's editor", () => {
  const { sut } = makeSUT();

  const command = sut.editCommandFor({ id: "ctrl+g" });

  expect(command).toBe("external");
});

test("a key that is no edit key gives no edit command", () => {
  const { sut } = makeSUT();

  const command = sut.editCommandFor({ id: "s", printable: "s" });

  expect(command).toBeUndefined();
});

test("ctrl+shift+n and shift+down scroll the preview down", () => {
  const { sut } = makeSUT();

  const commands = ["ctrl+shift+n", "shift+down"].map((id) => sut.commandFor({ id }));

  expect(commands).toEqual([
    { do: "scroll-preview", by: 1 },
    { do: "scroll-preview", by: 1 },
  ]);
});

test("ctrl+shift+p and shift+up scroll the preview up", () => {
  const { sut } = makeSUT();

  const commands = ["ctrl+shift+p", "shift+up"].map((id) => sut.commandFor({ id }));

  expect(commands).toEqual([
    { do: "scroll-preview", by: -1 },
    { do: "scroll-preview", by: -1 },
  ]);
});

test("backspace cuts the character before the filter's cursor", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "backspace" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "edit", edit: { to: "left", cut: true } });
});

test("a readline key edits the filter", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "ctrl+a" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "edit", edit: { to: "start" } });
});

test("a printable character types", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "a", printable: "a" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "type", text: "a" });
});

test("any other key is ignored", () => {
  const { sut } = makeSUT();
  const key: PickerKey = { id: "f5" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "ignore" });
});

test("a key named in a setting does that setting's action", () => {
  const { sut } = makeSUT({ pickerScopeKeys: "tab" });
  const key: PickerKey = { id: "tab" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "cycle-scope" });
});

test("a key that closes and also does another action closes", () => {
  const { sut } = makeSUT({ pickerInsertKeys: "enter", pickerCloseKeys: "enter" });
  const key: PickerKey = { id: "enter" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "close" });
});

test("a key that closes and also shows all keys closes", () => {
  const { sut } = makeSUT({ pickerHelpKeys: "escape" });
  const key: PickerKey = { id: "escape" };

  const command = sut.commandFor(key);

  expect(command).toEqual({ do: "close" });
});

test("the hints name each action after the first key that does it and mark those of the short key row", () => {
  const { sut } = makeSUT();

  const hints = sut.hints();

  expect(hints).toEqual([
    { key: "↑/↓", does: "move" },
    { key: "enter", does: "insert", compact: true },
    { key: "alt-i", does: "keep" },
    { key: "alt-↑", does: "above" },
    { key: "alt-↓", does: "below" },
    { key: "tab", does: "select" },
    { key: "ctrl-y", does: "copy" },
    { key: "alt-e", does: "edit" },
    { key: "ctrl-g", does: "editor" },
    { key: "ctrl-x", does: "delete" },
    { key: "ctrl-minus", does: "undo" },
    { key: "ctrl-space", does: "scope" },
    { key: "alt-p", does: "preview", compact: true },
    { key: "alt-r", does: "raw" },
    { key: "ctrl-shift-p/n", does: "scroll" },
    { key: "esc", does: "close", compact: true },
    { key: "ctrl-/", does: "all keys", compact: true },
  ]);
});

test("the hints show the first key of each setting", () => {
  const { sut } = makeSUT({
    pickerUpKeys: "k up",
    pickerDownKeys: "j",
    pickerInsertKeys: "ctrl+m enter",
    pickerCloseKeys: "q",
  });

  const hints = sut.hints();

  expect(hints).toEqual([
    { key: "k/j", does: "move" },
    { key: "ctrl-m", does: "insert", compact: true },
    { key: "alt-i", does: "keep" },
    { key: "alt-↑", does: "above" },
    { key: "alt-↓", does: "below" },
    { key: "tab", does: "select" },
    { key: "ctrl-y", does: "copy" },
    { key: "alt-e", does: "edit" },
    { key: "ctrl-g", does: "editor" },
    { key: "ctrl-x", does: "delete" },
    { key: "ctrl-minus", does: "undo" },
    { key: "ctrl-space", does: "scope" },
    { key: "alt-p", does: "preview", compact: true },
    { key: "alt-r", does: "raw" },
    { key: "ctrl-shift-p/n", does: "scroll" },
    { key: "q", does: "close", compact: true },
    { key: "ctrl-/", does: "all keys", compact: true },
  ]);
});

test("the edit hints name the first key that saves, cancels and opens the user's editor", () => {
  const { sut } = makeSUT({ pickerSaveKeys: "ctrl+o ctrl+s" });

  const hints = sut.editHints();

  expect(hints).toEqual([
    { key: "ctrl-o", does: "save", compact: true },
    { key: "ctrl-c", does: "cancel", compact: true },
    { key: "ctrl-g", does: "editor", compact: true },
  ]);
});

function makeSUT(values: Partial<StashSettings> = {}) {
  const settings = new SettingsStub(values);
  const sut = new SettingPickerKeys(settings);
  trackForMemoryLeaks(sut, "SettingPickerKeys");
  trackForMemoryLeaks(settings, "SettingsStub");
  return { sut };
}
