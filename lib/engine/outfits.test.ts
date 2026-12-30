import { describe, expect, it } from "vitest";
import { PLACEHOLDER_ITEMS } from "@/lib/data/placeholders";
import { SEASONS, type Item } from "@/lib/data/types";
import { ENGINE } from "./config";
import { outfitsWith, scoreOutfit } from "./outfits";
import { paletteName, paletteOf } from "./palette";

const closet: Item[] = PLACEHOLDER_ITEMS.map((item) => ({ ...item, createdAt: 0 }));
const make = (color: string, over: Partial<Item> = {}): Item => ({ id: color, name: "Piece", createdAt: 0, type: "top", subtype: "shirt", color, pattern: "solid", formality: 3, warmth: 2, seasons: [...SEASONS], ...over });
const palette = (...colors: string[]) => paletteOf(colors.map((color) => make(color)));

describe("palettes", () => {
  it("names the idea", () => {
    expect(palette("#ffffff", "#141414", "#808080").idea).toBe("Quiet neutrals, light against dark");
    expect(palette("#ffffff", "#141414", "#7b4a2a").idea).toMatch(/among quiet neutrals$/);
    expect(palette("#6e3424", "#8a5a3c", "#ffffff").idea).toMatch(/one color family$/);
    expect(paletteName([make("#1f2c47"), make("#ffffff"), make("#fefefe"), make("#8a5a2c")])).toBe("Navy, white and brown");
  });

  it("puts one accent above many colors, and loud colors last", () => {
    expect(palette("#ffffff", "#141414", "#a03020").value).toBeGreaterThan(palette("#7a8a48", "#a05a70", "#48708a").value);
    expect(palette("#d02020", "#20a040", "#2040d0").value).toBeLessThan(0.4);
  });
});

describe("outfits around one piece", () => {
  it("finds several for every sample in every season it is for", () => {
    for (const base of closet) for (const season of base.seasons) {
      const { list, matches } = outfitsWith(closet, base, season);
      expect(matches, `${base.name} ${season}`).toBe(true);
      expect(list.length, `${base.name} ${season}`).toBeGreaterThanOrEqual(2);
      for (const { pieces, score, reason } of list) {
        expect(pieces[0]).toBe(base);
        expect(new Set(pieces.map(({ type }) => type)).size).toBe(pieces.length);
        expect(["top", "bottom", "shoes"].every((type) => pieces.some((piece) => piece.type === type))).toBe(true);
        expect(pieces.every((piece) => piece.seasons.includes(season))).toBe(true);
        expect(pieces.filter(({ pattern }) => pattern !== "solid").length).toBeLessThanOrEqual(1);
        expect(score).toBeGreaterThanOrEqual(ENGINE.goodScore);
        expect(reason).not.toBe("");
      }
    }
  });

  it("shows different outfits, not one with other scarves", () => {
    const { list } = outfitsWith(closet, closet.find(({ id }) => id === "placeholder-breton")!, "autumn");
    expect(list).toHaveLength(ENGINE.outfits.count);
    const cores = list.map(({ pieces }) => pieces.slice(1).filter(({ type }) => type !== "accessory").map(({ id }) => id).join());
    expect(new Set(cores).size).toBe(cores.length);
    expect(new Set(list.map(({ pieces }) => pieces.find(({ type }) => type === "bottom"))).size).toBeGreaterThan(1);
  });

  it("dresses for the season", () => {
    const tee = closet.find(({ id }) => id === "placeholder-white-tee")!;
    expect(outfitsWith(closet, tee, "winter").list.every(({ pieces }) => pieces.some(({ type }) => type === "outerwear"))).toBe(true);
    expect(outfitsWith(closet, tee, "summer").list.some(({ pieces }) => pieces.some(({ type }) => type === "outerwear"))).toBe(false);
  });

  it("prefers colors that go together", () => {
    const red = make("#c02020");
    const legs = { type: "bottom", subtype: "chinos" } as const;
    const { list } = outfitsWith([make("#20a040", legs), make("#2b2d33", legs), make("#e0b020", legs)], red, "spring");
    expect(list[0]!.pieces[1]!.color).toBe("#2b2d33");
    expect(list[0]!.score).toBeGreaterThan(scoreOutfit([red, make("#20a040", legs)], "spring").score);
  });

  it("is honest when nothing fits, and quiet when there is nothing", () => {
    const loud = make("#d02020", { pattern: "striped", secondaryColor: "#20a040", formality: 1 });
    const other = make("#20a040", { type: "bottom", subtype: "chinos", pattern: "checked", secondaryColor: "#d02020", formality: 5 });
    expect(outfitsWith([other], loud, "spring")).toMatchObject({ matches: false, list: [{ pieces: [loud, other] }] });
    expect(outfitsWith([], loud, "spring")).toEqual({ list: [], matches: false });
  });

  it("stays quick in a large closet", () => {
    const many = Array.from({ length: 12 }, (_, i) => closet.map((item) => ({ ...item, id: `${item.id}-${i}` }))).flat();
    const start = performance.now();
    outfitsWith(many, many[0]!, "autumn");
    expect(performance.now() - start).toBeLessThan(600);
  });
});
