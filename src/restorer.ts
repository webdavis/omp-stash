export interface Restorer {
  insert(text: string): void;
  prepend(text: string): void;
  append(text: string): void;
}
