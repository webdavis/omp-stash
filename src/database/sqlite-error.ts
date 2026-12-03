export const SQLITE_BUSY = "SQLITE_BUSY";
export const SQLITE_LOCKED = "SQLITE_LOCKED";
export const SQLITE_READONLY = "SQLITE_READONLY";
export const SQLITE_CONSTRAINT = "SQLITE_CONSTRAINT";
export const SQLITE_IOERR_VNODE = "SQLITE_IOERR_VNODE";

export function hasSqliteCode(error: unknown, ...codes: string[]): boolean {
  const code = String((error as { code?: unknown }).code);
  return codes.some((prefix) => code.startsWith(prefix));
}
