export const SEPARATOR = " · ";

export function firstLineOf(text: string): string {
  return text.split("\n", 1)[0];
}
