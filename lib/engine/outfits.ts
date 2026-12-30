import type { Item, ItemType, Season } from "@/lib/data/types";
import { ENGINE } from "./config";
import { paletteOf } from "./palette";
import { scoreItem } from "./score";
import { CORE_TYPES } from "./suggest";

export interface OutfitIdea {
  /** The chosen piece first. */
  pieces: Item[];
  /** 0 to 100. */
  score: number;
  /** Why the colors work, or what holds the outfit back. */
  reason: string;
}

export interface OutfitIdeas {
  /** Best first, each one different from those before it. */
  list: OutfitIdea[];
  /** False when nothing goes well together and the list holds the closest outfits. */
  matches: boolean;
}

const LAYERS: ItemType[] = ["outerwear", "accessory"];

/** Judges a whole outfit: every piece against the rest, and the palette of all of them. */
export function scoreOutfit(pieces: Item[], season: Season): OutfitIdea {
  const { paletteShare } = ENGINE.outfits;
  const verdicts = pieces.map((piece) => scoreItem(piece, pieces.filter((other) => other !== piece), season));
  const palette = paletteOf(pieces);
  const worst = verdicts.reduce((a, b) => (b.score < a.score ? b : a));
  const mean = verdicts.reduce((sum, { score }) => sum + score, 0) / verdicts.length;
  // The weakest piece counts as much as all together.
  const fit = (mean + worst.score) / 2;
  const total = Math.round(fit * (1 - paletteShare) + palette.value * 100 * paletteShare);
  // A piece that fails, two patterns for example, cannot hide behind good colors.
  const failed = worst.score < ENGINE.goodScore;
  return { pieces, score: failed ? Math.min(total, worst.score) : total, reason: failed ? worst.reason : palette.idea };
}

/** Whole outfits around one piece, from what the closet has for the season. */
export function outfitsWith(closet: readonly Item[], base: Item, season: Season, count: number = ENGINE.outfits.count): OutfitIdeas {
  const { candidates, keep, layerSlack, layers, sameAgain } = ENGINE.outfits;
  const options = (type: ItemType) => closet
    .filter((item) => item.type === type && item.seasons.includes(season))
    .map((item) => ({ item, score: scoreItem(item, [base], season).score }))
    .sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id))
    .slice(0, candidates)
    .map(({ item }) => item);

  let combinations: Item[][] = [[base]];
  for (const type of CORE_TYPES) {
    if (type === base.type) continue;
    const found = options(type);
    // A closet without shoes still gets outfits.
    if (found.length > 0) combinations = combinations.flatMap((pieces) => found.map((item) => [...pieces, item]));
  }
  const best = (ideas: OutfitIdea[]) => ideas.sort((a, b) => b.score - a.score || idsOf(a).localeCompare(idsOf(b)));
  let ideas = best(combinations.map((pieces) => scoreOutfit(pieces, season)));

  for (const type of LAYERS) {
    const wanted = layers[season][type as "outerwear" | "accessory"];
    if (type === base.type || wanted === "never") continue;
    const found = options(type);
    if (found.length === 0) continue;
    ideas = best(ideas.slice(0, keep).flatMap((idea) => {
      const more = found.map((item) => scoreOutfit([...idea.pieces, item], season));
      if (wanted === "always") return more;
      return [idea, ...more.filter(({ score }) => score >= idea.score - layerSlack).map((layered) => ({ ...layered, score: Math.max(layered.score, idea.score) }))];
    }));
  }

  ideas = ideas.filter(({ pieces }) => pieces.length > 1);
  const good = ideas.filter(({ score }) => score >= ENGINE.goodScore);
  const matches = good.length > 0;
  const pool = matches ? good : ideas;
  const list: OutfitIdea[] = [];
  const wanted = matches ? count : Math.min(count, ENGINE.outfits.closest);
  while (list.length < wanted) {
    // A piece that has been shown before counts against an outfit, so the list stays varied.
    const worth = (idea: OutfitIdea) => idea.score - sameAgain * list.reduce((sum, shown) => sum + idea.pieces.filter((piece) => piece !== base && shown.pieces.includes(piece)).length, 0);
    const fresh = pool.filter((idea) => !list.some((shown) => coreOf(shown) === coreOf(idea)));
    if (fresh.length === 0) break;
    list.push(fresh.reduce((a, b) => (worth(b) > worth(a) ? b : a)));
  }
  return { list, matches };

  /** Another scarf alone does not make another outfit, unless the scarf is what it is about. */
  function coreOf({ pieces }: OutfitIdea) {
    return pieces.filter((piece) => piece !== base && piece.type !== "accessory").map(({ id }) => id).join();
  }
}

const idsOf = ({ pieces }: OutfitIdea) => pieces.map(({ id }) => id).join();
