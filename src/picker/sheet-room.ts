export type SheetRoom = { drafts: number; keys: boolean };

const MOST_DRAFTS = 10;

export function sheetRoomIn(_terminalRows: number, _keyRows: number): SheetRoom {
  return { drafts: MOST_DRAFTS, keys: true };
}
