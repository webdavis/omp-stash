const NAMED = "escape|enter|tab|space|backspace|delete|insert|clear|home|end|pageUp|pageDown|up|down|left|right";
const FUNCTION = "f([1-9]|[12]\\d|3[0-5])";
const KEY_NAME = new RegExp(`^(ctrl\\+)?(alt\\+)?(shift\\+)?(super\\+)?(${NAMED}|${FUNCTION}|[^\\sA-Z])$`);

export function keyNamesIn(text: string): string[] {
  return text.trim().split(/\s+/);
}

export function isKeyName(text: string): boolean {
  return KEY_NAME.test(text);
}
