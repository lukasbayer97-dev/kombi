import Dexie, { liveQuery, type EntityTable } from "dexie";
import { PLACEHOLDER_ITEMS } from "./placeholders";
import type { ClosetRepository } from "./repository";
import type { Item, Outfit } from "./types";

/** Raise this when the sample pieces change, so closets that still have them get the new ones. */
const SAMPLES_VERSION = 2;

type Meta = { key: string; value: unknown };

class ClosetDatabase extends Dexie {
  items!: EntityTable<Item, "id">;
  outfits!: EntityTable<Outfit, "id">;
  meta!: EntityTable<Meta, "key">;

  constructor(name: string) {
    super(name);
    this.version(1).stores({ items: "id, createdAt", outfits: "id, createdAt", meta: "key" });
  }
}

export function createDexieRepository(name = "kombi"): ClosetRepository {
  const db = new ClosetDatabase(name);

  /** Must run inside a transaction on items and outfits. */
  async function deleteItems(ids: string[]) {
    const gone = new Set(ids);
    await db.items.bulkDelete(ids);
    for (const outfit of await db.outfits.toArray()) {
      const itemIds = outfit.itemIds.filter((id) => !gone.has(id));
      if (itemIds.length === outfit.itemIds.length) continue;
      if (itemIds.length === 0) await db.outfits.delete(outfit.id);
      else await db.outfits.update(outfit.id, { itemIds });
    }
  }

  return {
    async prepare() {
      // One transaction, so two open tabs cannot both add the samples.
      await db.transaction("rw", db.items, db.meta, async () => {
        if ((await db.meta.get("samples"))?.value === SAMPLES_VERSION) return;
        await db.meta.put({ key: "samples", value: SAMPLES_VERSION });
        if (await db.meta.get("seeded")) {
          // Only samples nobody edited; edited and cleared ones stay as they are.
          for (const sample of PLACEHOLDER_ITEMS) {
            const old = await db.items.get(sample.id);
            if (old?.placeholder) await db.items.put({ ...sample, createdAt: old.createdAt });
          }
          return;
        }
        await db.meta.put({ key: "seeded", value: true });
        const now = Date.now();
        await db.items.bulkPut(PLACEHOLDER_ITEMS.map((item, i) => ({ ...item, createdAt: now + i })));
      });
    },

    watchItems(onChange, onError) {
      const subscription = liveQuery(() => db.items.orderBy("createdAt").toArray()).subscribe(onChange, onError);
      return () => subscription.unsubscribe();
    },

    watchOutfits(onChange, onError) {
      const subscription = liveQuery(() => db.outfits.orderBy("createdAt").reverse().toArray()).subscribe(onChange, onError);
      return () => subscription.unsubscribe();
    },

    async addItem(item) {
      const added: Item = { ...item, id: crypto.randomUUID(), createdAt: Date.now() };
      await db.items.add(added);
      return added;
    },

    async updateItem(id, changes) {
      const found = await db.items.update(id, { ...changes, placeholder: undefined });
      if (!found) throw new Error("This piece is no longer in your closet.");
    },

    async removeItem(id) {
      await db.transaction("rw", db.items, db.outfits, () => deleteItems([id]));
    },

    async clearPlaceholders() {
      return db.transaction("rw", db.items, db.outfits, async () => {
        const ids = (await db.items.filter((item) => item.placeholder === true).primaryKeys()) as string[];
        await deleteItems(ids);
        return ids.length;
      });
    },

    async saveOutfit({ itemIds, season }) {
      const outfit: Outfit = { id: crypto.randomUUID(), itemIds: [...itemIds], season, createdAt: Date.now() };
      await db.outfits.add(outfit);
      return outfit;
    },

    async updateOutfit(id, itemIds) {
      const found = await db.outfits.where("id").equals(id).count();
      if (!found) throw new Error("This outfit is no longer saved.");
      await db.outfits.update(id, { itemIds: [...itemIds] });
    },

    async removeOutfit(id) {
      await db.outfits.delete(id);
    },

    async exportCloset() {
      return db.transaction("r", db.items, db.outfits, async () => ({ items: await db.items.toArray(), outfits: await db.outfits.toArray() }));
    },

    async importCloset({ items, outfits }) {
      await db.transaction("rw", db.items, db.outfits, async () => {
        await db.items.bulkPut(items);
        await db.outfits.bulkPut(outfits);
      });
    },
  };
}
