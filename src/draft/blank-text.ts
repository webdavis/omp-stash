export function isBlank(text: string): boolean {
  return /^[ \t\n\r]*$/.test(text);
}
