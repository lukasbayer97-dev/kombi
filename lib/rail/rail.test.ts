import { describe, expect, it } from "vitest";
import { PLACEHOLDER_ITEMS } from "@/lib/data/placeholders";
import type { Item } from "@/lib/data/types";
import { pageOf, PER_RAIL } from "./paging";
import { hangs, toRailGarment } from "./to-rail-garment";

const item = (over: Partial<Item> = {}): Item => ({ ...PLACEHOLDER_ITEMS[0]!, createdAt: 0, ...over });
const url = (photo: Blob) => `blob:${photo.size}`;

describe("toRailGarment", () => {
  it("uses the illustration when there is no photo", () => {
    expect(toRailGarment(item({ subtype: "jeans", color: "#34435a" }), url)).toMatchObject({ kind: "trousers", color: "#34435a", image: undefined });
  });

  it("passes all three photos", () => {
    const photos = { frontPhoto: new Blob(["a"]), backPhoto: new Blob(["bb"]), sidePhoto: new Blob(["ccc"]) };
    expect(toRailGarment(item(photos), url)).toMatchObject({ image: "blob:1", backImage: "blob:2", sideImage: "blob:3" });
  });

  it("shows the photo of a sample until it becomes another piece", () => {
    expect(toRailGarment(item(), url).image).toBe("/samples/white-tee.webp");
    expect(toRailGarment(item({ name: "Mine", seasons: ["summer"] }), url).image).toBe("/samples/white-tee.webp");
    expect(toRailGarment(item({ color: "#203040" }), url).image).toBeUndefined();
    expect(toRailGarment(item({ id: "abc" }), url).image).toBeUndefined();
    expect(toRailGarment(item({ frontPhoto: new Blob(["abc"]) }), url).image).toBe("blob:3");
  });

  it("never adds a price tag", () => {
    expect(toRailGarment(item(), url).tag).toBeUndefined();
  });

  it("puts shoes and accessories on the shelf", () => {
    expect(["top", "bottom", "outerwear", "shoes", "accessory"].map((t) => hangs(t as Item["type"]))).toEqual([true, true, true, false, false]);
  });
});

describe("pageOf", () => {
  const list = Array.from({ length: 30 }, (_, i) => i);

  it("shows at most twelve", () => {
    expect(PER_RAIL).toBe(12);
    expect(pageOf(list, 1)).toMatchObject({ page: 1, pages: 3, from: 1, to: 12 });
    expect(pageOf(list, 3)).toMatchObject({ page: 3, from: 25, to: 30 });
    expect(pageOf(list, 3).items).toEqual([24, 25, 26, 27, 28, 29]);
  });

  it("stays in range", () => {
    expect(pageOf(list, 99).page).toBe(3);
    expect(pageOf(list, Number.NaN).page).toBe(1);
    expect(pageOf(list, -2).page).toBe(1);
    expect(pageOf([], 1)).toMatchObject({ page: 1, pages: 1, items: [] });
  });
});
