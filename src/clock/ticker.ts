export interface Ticker {
  every(milliseconds: number, run: () => void): () => void;
}
