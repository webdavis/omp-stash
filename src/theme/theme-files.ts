export interface ThemeFiles {
  modified(path: string): number | undefined;
  text(path: string): string | undefined;
}
