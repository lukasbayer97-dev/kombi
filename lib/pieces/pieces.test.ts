import { describe, expect, it } from "vitest";
import { PLACEHOLDER_ITEMS } from "@/lib/data/placeholders";
import type { Item } from "@/lib/data/types";
import { indexAt, nearest } from "./grid";
import { photoOf, stands, viewsOf } from "./picture";

const item = (over: Partial<Item> = {}): Item => ({ ...PLACEHOLDER_ITEMS[0]!, createdAt: 0, ...over });
const url = (photo: Blob) => `blob:${photo.size}`;

describe("pictures", () => {
  it("draws a piece without a photo, from both sides", () => {
    const drawn = item({ subtype: "jeans", color: "#34435a" });
    expect(photoOf(drawn, "front", url)).toBeUndefined();
    expect(viewsOf(drawn)).toEqual(["front", "back"]);
  });

  it("offers only the sides that were photographed", () => {
    const photos = { frontPhoto: new Blob(["a"]), backPhoto: new Blob(["bb"]), sidePhoto: new Blob(["ccc"]) };
    expect(viewsOf(item(photos))).toEqual(["front", "back", "side"]);
    expect(viewsOf(item(photos)).map((view) => photoOf(item(photos), view, url))).toEqual(["blob:1", "blob:2", "blob:3"]);
    expect(viewsOf(item({ frontPhoto: photos.frontPhoto }))).toEqual(["front"]);
  });

  it("shows the photo of a sample until it becomes another piece", () => {
    expect(photoOf(item(), "front", url)).toBe("/samples/white-tee.webp");
    expect(viewsOf(item())).toEqual(["front"]);
    expect(photoOf(item({ name: "Mine", seasons: ["summer"] }), "front", url)).toBe("/samples/white-tee.webp");
    expect(photoOf(item({ color: "#203040" }), "front", url)).toBeUndefined();
    expect(photoOf(item({ id: "abc" }), "front", url)).toBeUndefined();
    expect(photoOf(item({ frontPhoto: new Blob(["abc"]) }), "front", url)).toBe("blob:3");
  });

  it("knows what stands", () => {
    expect((["top", "bottom", "outerwear", "shoes", "accessory"] as const).map(stands)).toEqual([false, false, false, true, true]);
  });
});

describe("the endless grid", () => {
  const counts = [1, 2, 3, 4, 5, 6, 7, 8, 12, 25, 60];

  it("has every piece in every row, however far away", () => {
    for (const count of counts) for (const row of [-41, 0, 7]) {
      const seen = new Set(Array.from({ length: count }, (_, c) => indexAt(c - 1000, row, count)));
      expect(seen.size).toBe(count);
    }
  });

  it("never puts a piece next to itself", () => {
    for (const count of counts.filter((n) => n > 1)) for (let r = -5; r < 5; r++) for (let c = -5; c < 5; c++) {
      expect(indexAt(c, r, count)).not.toBe(indexAt(c + 1, r, count));
      expect(indexAt(c, r, count)).not.toBe(indexAt(c, r + 1, count));
    }
  });

  it("finds a square with the piece close by", () => {
    for (const count of counts) for (let index = 0; index < count; index++) {
      const { column, row } = nearest(index, count, { x: -20.5, y: 33.5 });
      expect(indexAt(column, row, count)).toBe(index);
    }
    expect(nearest(0, 7, { x: 0.5, y: 0.5 })).toEqual({ column: 0, row: 0 });
  });
});
