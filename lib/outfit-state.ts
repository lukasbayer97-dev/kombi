import type { Item, ItemType, Season } from "./data/types";
import { nextType } from "./engine";
import { parseType } from "./routes";

/**
 * The outfit in the address bar, so refresh and the back button work.
 * Unknown pieces, other seasons and second pieces of a type are left out.
 */
export function readOutfit(closet: Item[], season: Season, itemsParam: string | null): Item[] {
  const outfit: Item[] = [];
  for (const id of itemsParam?.split(",") ?? []) {
    const item = closet.find((piece) => piece.id === id);
    if (item && item.seasons.includes(season) && !outfit.some((piece) => piece.type === item.type)) outfit.push(item);
  }
  return outfit;
}

/** The type to choose now, or "outfit" to show the whole outfit. */
export function readShown(outfit: Item[], showParam: string | null): ItemType | "outfit" {
  if (showParam === "outfit") return "outfit";
  return parseType(showParam ?? "") ?? nextType(outfit) ?? "outfit";
}

/** Adds a piece, in the place of the one it replaces. */
export function withPiece(outfit: Item[], item: Item): Item[] {
  return outfit.some(({ type }) => type === item.type) ? outfit.map((piece) => (piece.type === item.type ? item : piece)) : [...outfit, item];
}

export function sameOutfit(a: string[], b: string[]) {
  return a.length === b.length && a.every((id) => b.includes(id));
}

/** From head to toe, the way an outfit is read. */
export const WEAR_ORDER: ItemType[] = ["outerwear", "top", "bottom", "shoes", "accessory"];
