import { ITEM_TYPES, type Item, type ItemType, type Season } from "@/lib/data/types";
import { ENGINE } from "./config";
import { scoreItem, type Verdict } from "./score";

/** An outfit is complete with these. Outerwear and accessories are extra. */
export const CORE_TYPES: ItemType[] = ["top", "bottom", "shoes"];

/** The order in which missing pieces are suggested. */
export const SUGGEST_ORDER: ItemType[] = [...CORE_TYPES, ...ITEM_TYPES.filter((type) => !CORE_TYPES.includes(type))];

export interface Suggestion extends Verdict { item: Item }

export interface Suggestions {
  /** Best match first. */
  list: Suggestion[];
  /** False when nothing matches well and the list holds the closest pieces. */
  matches: boolean;
}

/** Ranks the pieces of one type against everything else in the outfit. */
export function suggest(closet: Item[], outfit: Item[], season: Season, type: ItemType): Suggestions {
  const others = outfit.filter((piece) => piece.type !== type);
  const worn = new Set(outfit.map(({ id }) => id));
  const list = closet
    .filter((item) => item.type === type && item.seasons.includes(season) && !worn.has(item.id))
    .map((item) => ({ item, ...scoreItem(item, others, season) }))
    .sort((a, b) => b.score - a.score || b.item.createdAt - a.item.createdAt || a.item.id.localeCompare(b.item.id));
  const matches = list.some(({ score }) => score >= ENGINE.goodScore);
  return { list: matches ? list : list.slice(0, ENGINE.closestCount), matches };
}

/** The next type to choose, or undefined when every type is there. */
export function nextType(outfit: Item[]) {
  return SUGGEST_ORDER.find((type) => !outfit.some((piece) => piece.type === type));
}

/** True when nothing essential is missing that the closet could offer. */
export function isComplete(closet: Item[], outfit: Item[], season: Season) {
  return outfit.length > 1 && CORE_TYPES.every((type) =>
    outfit.some((piece) => piece.type === type) || !closet.some((item) => item.type === type && item.seasons.includes(season)));
}

/** Keeps the first piece and builds a new outfit around it. */
export function shuffle(closet: Item[], outfit: Item[], season: Season, random: () => number = Math.random): Item[] {
  const base = outfit[0];
  if (!base) return [];
  const types = SUGGEST_ORDER.filter((type) => type !== base.type && (CORE_TYPES.includes(type) || outfit.some((piece) => piece.type === type)));
  const result = [base];
  for (const type of types) {
    const { list } = suggest(closet, result, season, type);
    const best = list[0];
    if (!best) continue;
    const close = list.filter(({ score }) => score >= best.score - ENGINE.shuffleSpread && (score >= ENGINE.goodScore || score === best.score));
    const fresh = close.filter(({ item }) => !outfit.some(({ id }) => id === item.id));
    const pool = fresh.length > 0 ? fresh : close;
    result.push((pool[Math.floor(random() * pool.length)] ?? best).item);
  }
  return result;
}
