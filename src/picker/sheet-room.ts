export type SheetRoom = { drafts: number; keys: boolean };

const ROWS_KEPT_FOR_THE_PROMPT = 6;
const FRAME_AND_SEARCH_ROWS = 3;
const MOST_DRAFTS = 10;

export function sheetRoomIn(terminalRows: number, keyRows: number): SheetRoom {
  const room = terminalRows - ROWS_KEPT_FOR_THE_PROMPT - FRAME_AND_SEARCH_ROWS;
  return { drafts: Math.min(MOST_DRAFTS, room - keyRows), keys: true };
}
