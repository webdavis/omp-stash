export interface KeyConflicts {
  holderOf(key: string): string | undefined;
}
