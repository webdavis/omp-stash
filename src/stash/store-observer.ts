export interface StoreObserver {
  changed(): Promise<void>;
}
