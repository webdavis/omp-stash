export interface Prompt {
  text(): string;
  replace(text: string): void;
}
