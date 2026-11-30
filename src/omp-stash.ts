import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { ompStashWith } from "./omp-stash-with.ts";
import { realOutside } from "./real-outside.ts";

export default async function ompStash(omp: ExtensionAPI): Promise<void> {
  await ompStashWith(realOutside(omp));
}
