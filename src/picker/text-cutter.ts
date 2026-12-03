export interface TextCutter {
  widthOf(text: string): number;
  cut(text: string, width: number): string;
}
