import type { ItemType, Season, Subtype } from "@/lib/data/types";

/** Everything that tunes the suggestions. */
export const ENGINE = {
  /** Share of each rule in the score. They add up to 100. */
  weights: { color: 35, formality: 25, warmth: 20, pattern: 20 },

  /** Below this score a piece does not match well. */
  goodScore: 50,
  /** A rule below this value (0 to 1) is named in the reason, whatever the score. */
  failedRule: 0.4,
  /** How many of the closest pieces to show when nothing matches well. */
  closestCount: 5,

  color: {
    /** OKLCH chroma. Below neutral a color goes with everything, above saturated it is loud. */
    neutralChroma: 0.05,
    saturatedChroma: 0.13,
    /** Hue distance in degrees. */
    tonalHue: 25,
    analogousHue: 60,
    complementaryHue: 150,
    /** Lightness difference that reads as light against dark, 0 to 1. */
    contrast: 0.2,
    values: { contrast: 1, neutral: 0.9, tonal: 0.95, analogous: 0.85, complementary: 0.85, tone: 0.8, clashMuted: 0.7, clashStrong: 0.1 },
    /** Applied when both colors are saturated. */
    saturatedPairFactor: 0.55,
    /** How much the second color of a patterned piece counts. */
    secondaryShare: 0.25,
  },

  /** Value by the largest formality gap in the outfit, 0 to 4. */
  formality: [1, 0.9, 0.45, 0.1, 0],

  warmth: {
    /** Fitting warmth per piece. The outfit is judged on the total. */
    ideal: {
      spring: { top: 2, bottom: 2, outerwear: 3, shoes: 2, accessory: 2 },
      summer: { top: 1, bottom: 1, outerwear: 2, shoes: 2, accessory: 1 },
      autumn: { top: 3, bottom: 3, outerwear: 3, shoes: 3, accessory: 3 },
      winter: { top: 4, bottom: 4, outerwear: 5, shoes: 4, accessory: 4 },
    } satisfies Record<Season, Record<ItemType, number>>,
    /** Difference in the total that still counts as perfect. */
    slack: 1,
    /** These do not keep anyone warm, so they are left out. */
    ignore: ["belt", "bag"] as Subtype[],
  },

  pattern: {
    /** Value of a patterned piece next to another one. */
    second: 0,
    /** No piece that breaks "one bold pattern per outfit" scores higher than this. */
    cap: 45,
  },

  /** Whole outfits around one piece. */
  outfits: {
    /** How many to show, and how many when nothing goes well together. */
    count: 6,
    closest: 2,
    /** How much the palette counts next to the fit of the single pieces, 0 to 1. */
    paletteShare: 0.35,
    /** Pieces of each type to try, and outfits to keep before layers are added. */
    candidates: 10,
    keep: 24,
    /** Something to wear over it, and something extra. "maybe" adds it when the outfit stays about as good. */
    layers: {
      spring: { outerwear: "maybe", accessory: "maybe" },
      summer: { outerwear: "never", accessory: "maybe" },
      autumn: { outerwear: "maybe", accessory: "maybe" },
      winter: { outerwear: "always", accessory: "maybe" },
    } as Record<Season, Record<"outerwear" | "accessory", "never" | "maybe" | "always">>,
    layerSlack: 3,
    /** Points an outfit loses for every piece that was already in one above it. */
    sameAgain: 6,
  },

  /** Colors of a whole outfit, 0 to 1. */
  palette: {
    values: { accent: 1, tonal: 1, neutral: 0.95, complementary: 0.9, analogous: 0.85, flat: 0.75, mixed: 0.45 },
    /** Applied when more than one color is saturated. */
    loudFactor: 0.5,
  },

  /** Shuffle picks among pieces at most this far below the best one. */
  shuffleSpread: 15,
} as const;
