export interface PreviewMemory {
  shown(): boolean;
  remember(shown: boolean): void;
}
