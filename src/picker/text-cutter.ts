export interface TextCutter {
  widthOf(text: string): number;
  cut(text: string, width: number): string;
  cutStart(text: string, width: number): string;
  pad(text: string, width: number): string;
}
