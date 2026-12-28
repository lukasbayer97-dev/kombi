import type { Item, NewItem, Outfit } from "./types";

export interface ClosetData { items: Item[]; outfits: Outfit[] }

/**
 * The only way the app reads or writes the closet. The local implementation is
 * in dexie-repository.ts; a synced one can replace it without touching the UI.
 */
export interface ClosetRepository {
  /** Fills a brand-new closet with the sample pieces. Does nothing afterwards. */
  prepare(): Promise<void>;

  /** Calls back now and after every change. Returns an unsubscribe function. */
  watchItems(onChange: (items: Item[]) => void, onError: (error: unknown) => void): () => void;
  watchOutfits(onChange: (outfits: Outfit[]) => void, onError: (error: unknown) => void): () => void;

  addItem(item: NewItem): Promise<Item>;
  /** Editing a sample piece makes it the user's own. */
  updateItem(id: string, changes: Partial<NewItem>): Promise<void>;
  /** Also takes the piece out of saved outfits. */
  removeItem(id: string): Promise<void>;
  /** Removes every sample piece, also from saved outfits. Returns how many. */
  clearPlaceholders(): Promise<number>;

  saveOutfit(outfit: Pick<Outfit, "itemIds" | "season">): Promise<Outfit>;
  updateOutfit(id: string, itemIds: string[]): Promise<void>;
  removeOutfit(id: string): Promise<void>;

  exportCloset(): Promise<ClosetData>;
  /** Adds everything. A piece or outfit that is already here is replaced by the imported one. */
  importCloset(data: ClosetData): Promise<void>;
}
