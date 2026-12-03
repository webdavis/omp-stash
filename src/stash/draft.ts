import { folderNameOf } from "./folder-name.ts";

export type Project = { root: string; name: string; branch?: string; repo?: string; remote?: string };
export type Origin = { path?: string; project?: Project; session?: string; profile?: string };
export type NewDraft = { text: string; origin: Origin };
export type Draft = { id: number; text: string; stashedAt?: Date; origin: Origin; storedBytes?: Uint8Array };

export function projectAt(root: string, name?: string): Project {
  return { root, name: name ?? folderNameOf(root) };
}
