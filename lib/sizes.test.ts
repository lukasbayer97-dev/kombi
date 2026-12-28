import { expect, it } from "vitest";
import { ITEM_TYPES, SUBTYPES } from "./data/types";
import { hasSize, labelOf, sizesFor } from "./sizes";

it("offers European sizes that fit the kind of piece, each once", () => {
  for (const type of ITEM_TYPES) for (const subtype of SUBTYPES[type]) {
    const all = sizesFor(type, subtype).flatMap(({ sizes }) => sizes);
    expect(all.length).toBeGreaterThan(0);
    expect(new Set(all).size).toBe(all.length);
  }
  expect(hasSize("shoes", "boots", "EU 42.5")).toBe(true);
  expect(hasSize("shoes", "boots", "M")).toBe(false);
  expect(hasSize("bottom", "jeans", "EU 50")).toBe(true);
  expect(hasSize("accessory", "belt", "90 cm")).toBe(true);
});

it("names brand and size in one line", () => {
  expect(labelOf({ brand: "Arket", size: "M" })).toBe("Arket · Size M");
  expect(labelOf({ size: "EU 42" })).toBe("EU 42");
  expect(labelOf({})).toBeUndefined();
});
