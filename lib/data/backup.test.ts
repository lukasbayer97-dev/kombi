import "fake-indexeddb/auto";
import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { packCloset, unpackCloset } from "./backup";
import { createDexieRepository } from "./dexie-repository";
import type { Item } from "./types";

const photo = (text: string) => new Blob([text], { type: "image/webp" });
const item: Item = { id: "a", name: "Shirt", createdAt: 5, type: "top", subtype: "shirt", color: "#aabbcc", secondaryColor: "#112233", pattern: "striped", formality: 3, warmth: 2, seasons: ["spring", "winter"], brand: "Arket", size: "EU 40", frontPhoto: photo("front"), sidePhoto: photo("side") };
const outfit = { id: "o", itemIds: ["a", "gone"], season: "winter" as const, createdAt: 6 };
const file = (closet: unknown) => new Blob([zipSync({ "closet.json": strToU8(JSON.stringify(closet)) }) as Uint8Array<ArrayBuffer>]);

describe("closet file", () => {
  it("brings back everything, photos included", async () => {
    const back = await unpackCloset(await packCloset({ items: [item], outfits: [outfit] }));
    const { frontPhoto, sidePhoto } = back.items[0]!;
    const plain = { frontPhoto: undefined, sidePhoto: undefined };
    expect({ ...back.items[0], ...plain }).toEqual({ ...item, ...plain });
    expect([await frontPhoto!.text(), await sidePhoto!.text(), frontPhoto!.type]).toEqual(["front", "side", "image/webp"]);
    expect(back.items[0]!.backPhoto).toBeUndefined();
    expect(back.outfits).toEqual([{ ...outfit, itemIds: ["a"] }]);
  });

  it("refuses other files, damaged ones and newer formats", async () => {
    await expect(unpackCloset(new Blob(["hello"]))).rejects.toThrow("not a Kombi closet file");
    await expect(unpackCloset(file({ items: [] }))).rejects.toThrow("not a Kombi closet file");
    await expect(unpackCloset(file({ app: "kombi", format: 99, items: [], outfits: [] }))).rejects.toThrow("newer version");
    const good = { ...item, frontPhoto: undefined, sidePhoto: undefined };
    for (const bad of [{ color: "red" }, { formality: 9 }, { type: "hat" }, { subtype: "boots" }, { seasons: [] }, { name: "" }, { size: 40 }, { brand: "" }, { photos: { frontPhoto: { file: "missing", type: "image/png" } } }, { photos: { frontPhoto: { file: "closet.json", type: "text/html" } } }]) {
      await expect(unpackCloset(file({ app: "kombi", format: 1, items: [{ ...good, ...bad }], outfits: [] }))).rejects.toThrow("damaged");
    }
  });

  it("adds to a closet without removing what is there", async () => {
    const repository = createDexieRepository("backup-test");
    const own = await repository.addItem({ ...item, name: "Mine" });
    await repository.importCloset({ items: [item], outfits: [] });
    await repository.importCloset({ items: [{ ...item, name: "Newer" }], outfits: [] });
    const { items } = await repository.exportCloset();
    expect(items.map(({ name }) => name).sort()).toEqual(["Mine", "Newer"]);
    expect(items.some(({ id }) => id === own.id)).toBe(true);
  });
});
