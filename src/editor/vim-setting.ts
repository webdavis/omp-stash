export interface VimSetting {
  on(): boolean;
  startMode(): "insert" | "normal";
}
