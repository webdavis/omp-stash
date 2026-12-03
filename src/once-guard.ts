export interface OnceGuard {
  once(key: string, action: () => void): void;
}
