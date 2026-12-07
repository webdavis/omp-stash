export type SheetRoom = { drafts: number; keys: boolean };

const ROWS_KEPT_FOR_THE_PROMPT = 6;
const FRAME_AND_SEARCH_ROWS = 3;
const MOST_DRAFTS = 10;
const FEWEST_DRAFTS_BESIDE_THE_KEYS = 3;

export function sheetRoomIn(terminalRows: number, keyRows: number): SheetRoom {
  const room = terminalRows - ROWS_KEPT_FOR_THE_PROMPT - FRAME_AND_SEARCH_ROWS;
  const keys = room - keyRows >= FEWEST_DRAFTS_BESIDE_THE_KEYS;
  return { drafts: Math.min(MOST_DRAFTS, Math.max(1, room - (keys ? keyRows : 0))), keys };
}
