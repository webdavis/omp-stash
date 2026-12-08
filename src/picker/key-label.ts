import { keyNamesIn } from "../settings/key-name.ts";

const SHOWN: Record<string, string> = { up: "↑", down: "↓", left: "←", right: "→", escape: "esc", "-": "minus" };

export function keyLabelOf(keys: string): string {
  return partsOf(keys).join("-");
}

export function keyPairLabelOf(firstKeys: string, secondKeys: string): string {
  const first = partsOf(firstKeys);
  const second = partsOf(secondKeys);
  let shared = 0;
  while (shared < first.length - 1 && shared < second.length - 1 && first[shared] === second[shared]) shared++;
  const own = `${first.slice(shared).join("-")}/${second.slice(shared).join("-")}`;
  return [...first.slice(0, shared), own].join("-");
}

function partsOf(keys: string): string[] {
  const [key] = keyNamesIn(keys);
  return key.split("+").map((part) => SHOWN[part] ?? part);
}
