export interface Restorer {
  intoBlankPrompt(text: string): void;
  insert(text: string): void;
  prepend(text: string): void;
  append(text: string): void;
}
