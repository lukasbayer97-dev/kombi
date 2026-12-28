import "fake-indexeddb/auto";
import Dexie from "dexie";
import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { createDexieRepository } from "./dexie-repository";
import { PLACEHOLDER_ITEMS, samplePhoto } from "./placeholders";
import type { ClosetRepository } from "./repository";
import { ITEM_TYPES, SEASONS, SUBTYPES, type Item, type NewItem, type Outfit } from "./types";

let name = "";
let count = 0;
let closet: ClosetRepository;

const first = <T,>(watch: (ok: (data: T) => void, fail: (e: unknown) => void) => () => void) =>
  new Promise<T>((resolve, reject) => {
    const stop = watch((data) => { resolve(data); queueMicrotask(() => stop()); }, reject);
  });
const items = () => first<Item[]>(closet.watchItems);
const outfits = () => first<Outfit[]>(closet.watchOutfits);

const mine: NewItem = { name: "My tee", type: "top", subtype: "t-shirt", color: "#ffffff", pattern: "solid", formality: 2, warmth: 1, seasons: ["summer"] };

beforeEach(() => {
  name = `test-${count++}`;
  closet = createDexieRepository(name);
});

describe("placeholder data", () => {
  it("covers every type in every season", () => {
    for (const season of SEASONS) for (const type of ITEM_TYPES) {
      expect(PLACEHOLDER_ITEMS.some((i) => i.type === type && i.seasons.includes(season)), `${type} in ${season}`).toBe(true);
    }
  });

  it("is valid", () => {
    expect(new Set(PLACEHOLDER_ITEMS.map((i) => i.id)).size).toBe(PLACEHOLDER_ITEMS.length);
    for (const item of PLACEHOLDER_ITEMS) {
      expect(SUBTYPES[item.type] as readonly string[]).toContain(item.subtype);
      expect(item.color).toMatch(/^#[0-9a-f]{6}$/);
      expect(existsSync(`public${samplePhoto({ ...item, createdAt: 0 })}`), item.name).toBe(true);
      expect(item.pattern === "solid" || item.secondaryColor !== undefined, item.name).toBe(true);
    }
  });
});

describe("closet repository", () => {
  it("adds the samples once, even when opened twice at the same time", async () => {
    await Promise.all([closet.prepare(), createDexieRepository(name).prepare()]);
    expect(await items()).toHaveLength(PLACEHOLDER_ITEMS.length);
  });

  it("renews old samples once, and leaves edited and removed ones alone", async () => {
    const [first, second, third] = PLACEHOLDER_ITEMS.map(({ id }) => id) as [string, string, string];
    // A closet from before the photos.
    const old = new Dexie(name);
    old.version(1).stores({ items: "id, createdAt", outfits: "id, createdAt", meta: "key" });
    await old.table("meta").put({ key: "seeded", value: true });
    await old.table("items").bulkPut([
      { ...PLACEHOLDER_ITEMS[0], name: "Old name", createdAt: 7 },
      { ...PLACEHOLDER_ITEMS[1], name: "Mine now", createdAt: 8, placeholder: undefined },
    ]);
    old.close();

    await closet.prepare();
    expect((await items()).map(({ id, name, createdAt }) => [id, name, createdAt])).toEqual([[first, "White T-shirt", 7], [second, "Mine now", 8]]);
    await closet.removeItem(first);
    await closet.prepare();
    const left = (await items()).map(({ id }) => id);
    expect(left).toEqual([second]);
    expect(left).not.toContain(third);
  });

  it("clears the samples, keeps my pieces, and does not add samples again", async () => {
    await closet.prepare();
    const added = await closet.addItem(mine);
    expect(await closet.clearPlaceholders()).toBe(PLACEHOLDER_ITEMS.length);
    await closet.prepare();
    expect((await items()).map((i) => i.id)).toEqual([added.id]);
  });

  it("keeps a sample I edited", async () => {
    await closet.prepare();
    const id = PLACEHOLDER_ITEMS[0]!.id;
    await closet.updateItem(id, { name: "Really mine" });
    await closet.clearPlaceholders();
    expect((await items()).map((i) => i.name)).toEqual(["Really mine"]);
  });

  it("takes removed pieces out of outfits and drops empty outfits", async () => {
    await closet.prepare();
    const added = await closet.addItem(mine);
    const sample = PLACEHOLDER_ITEMS[0]!.id;
    const mixed = await closet.saveOutfit({ itemIds: [added.id, sample], season: "summer" });
    await closet.saveOutfit({ itemIds: [sample], season: "summer" });
    await closet.clearPlaceholders();
    expect(await outfits()).toEqual([{ ...mixed, itemIds: [added.id] }]);
  });

  it("reports an edit to a piece that is gone", async () => {
    await expect(closet.updateItem("nope", { name: "x" })).rejects.toThrow();
  });

  it("tells watchers about changes", async () => {
    const seen: number[] = [];
    const stop = closet.watchItems((list) => seen.push(list.length), () => {});
    await new Promise((r) => setTimeout(r, 30));
    await closet.addItem(mine);
    await new Promise((r) => setTimeout(r, 30));
    stop();
    expect(seen).toEqual([0, 1]);
  });
});

describe("editing an outfit", () => {
  it("changes its pieces and keeps its place", async () => {
    const saved = await closet.saveOutfit({ itemIds: ["a", "b"], season: "autumn" });
    await closet.updateOutfit(saved.id, ["a", "c"]);
    expect(await outfits()).toEqual([{ ...saved, itemIds: ["a", "c"] }]);
    await expect(closet.updateOutfit("gone", ["a"])).rejects.toThrow("no longer saved");
  });
});
