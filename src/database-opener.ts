import type { Database } from "./database.ts";

export interface DatabaseOpener {
  open(): Database;
}
