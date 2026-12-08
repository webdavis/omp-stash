export interface ThemeNotices {
  noFile(name: string, path: string): void;
  notTheme(name: string, path: string): void;
  notColour(name: string, slot: string, value: unknown): void;
}
