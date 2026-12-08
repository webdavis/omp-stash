export interface Clipboard {
  copy(text: string): void;
  read(): Promise<string>;
}
