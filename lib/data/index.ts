import { createDexieRepository } from "./dexie-repository";
import type { ClosetRepository } from "./repository";

/** Swap this line to add sync. */
export const closet: ClosetRepository = createDexieRepository();

export * from "./types";
