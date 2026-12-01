export interface OnceGuard {
  firstTime(key: string): boolean;
}
