import type { Item, ItemType, Subtype } from "./data/types";

export interface SizeGroup { label: string; sizes: string[] }

const steps = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);

const LETTERS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"];
const letters: SizeGroup = { label: "Letters", sizes: LETTERS };
/** Women's sizes start at 32, men's end at 64. */
const clothes: SizeGroup = { label: "European", sizes: steps(32, 64, 2).map((size) => `EU ${size}`) };
const one: SizeGroup = { label: "Other", sizes: ["One size"] };
const centimeters = (label: string, from: number, to: number, by: number): SizeGroup => ({ label, sizes: steps(from, to, by).map((size) => `${size} cm`) });

/** The European sizes a kind of piece comes in. */
export function sizesFor(type: ItemType, subtype: Subtype): SizeGroup[] {
  if (type === "shoes") return [{ label: "European", sizes: steps(35, 50, 0.5).map((size) => `EU ${size}`) }];
  if (subtype === "belt") return [centimeters("Length", 65, 130, 5), letters];
  if (subtype === "cap") return [one, centimeters("Head", 52, 64, 1), letters];
  if (type === "accessory") return [one];
  if (subtype === "shirt") return [letters, clothes, { label: "Collar", sizes: steps(36, 48, 1).map((size) => `Collar ${size}`) }];
  return [letters, clothes];
}

export const hasSize = (type: ItemType, subtype: Subtype, size: string) => sizesFor(type, subtype).some(({ sizes }) => sizes.includes(size));

/** Brand and size in one line, or nothing. */
export function labelOf({ brand, size }: Pick<Item, "brand" | "size">): string | undefined {
  return [brand, size && (LETTERS.includes(size) ? `Size ${size}` : size)].filter(Boolean).join(" · ") || undefined;
}
