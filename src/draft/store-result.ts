export type StoreFailure = "locked" | "read-only" | "rejected" | "unavailable";
export type AddResult = { stashed: number } | { failed: StoreFailure };
export type RemoveResult = { removed: number } | { failed: StoreFailure };
export type UpdateResult = { updated: number } | { failed: StoreFailure };
