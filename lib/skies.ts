import { ITEM_TYPES, SEASONS, type ItemType, type Season } from "./data/types";
import { rgbToLab, type Lab } from "./oklab";

/**
 * Four skies, one per season, painted like bokashi prints: a few colors that
 * run into each other from top to bottom. `at` is the height of each color,
 * from 0 (top) to 1 (horizon).
 */
export type Sky = { line: string; colors: readonly { hex: string; at: number }[]; /** The wave that opens the season: from its soft crest to the color the page keeps, --ground-* in styles/tokens.css. */ wave: readonly string[] };

export const SKIES: Record<Season, Sky> = {
  // Lilac dawn over blossom.
  spring: {
    line: "First blossom",
    colors: [{ hex: "#7d78e0", at: 0 }, { hex: "#8dbcf8", at: 0.28 }, { hex: "#ffeecb", at: 0.52 }, { hex: "#ff9fbe", at: 0.75 }, { hex: "#ea4c8b", at: 1 }],
    wave: ["#7d78e0", "#8dbcf8", "#ffeecb", "#ffc4c6", "#ff9fbe"],
  },
  // Deep blue noon over a field of grain.
  summer: {
    line: "Long, bright days",
    colors: [{ hex: "#123a8c", at: 0 }, { hex: "#3488d8", at: 0.27 }, { hex: "#e3f0ee", at: 0.52 }, { hex: "#f6de62", at: 0.74 }, { hex: "#d29a1e", at: 1 }],
    wave: ["#3488d8", "#86c0ec", "#e3f0ee", "#faea96", "#f6de62"],
  },
  // A cool evening above burning leaves.
  autumn: {
    line: "Low sun",
    colors: [{ hex: "#a5a3e2", at: 0 }, { hex: "#a9bbdd", at: 0.32 }, { hex: "#f0a35c", at: 0.55 }, { hex: "#ee6a24", at: 0.78 }, { hex: "#c5301c", at: 1 }],
    wave: ["#a5a3e2", "#f0c08c", "#f0a35c", "#ee6a24", "#b32c16"],
  },
  // Night that clears towards snow.
  winter: {
    line: "Light on snow",
    colors: [{ hex: "#070d30", at: 0 }, { hex: "#123a8a", at: 0.3 }, { hex: "#4a9ade", at: 0.56 }, { hex: "#bfdcf0", at: 0.8 }, { hex: "#e6e8f3", at: 1 }],
    // Upwards, from snow into the night: snow alone would hardly show on paper.
    wave: ["#e6e8f3", "#bfdcf0", "#4a9ade", "#123a8a", "#0c1f5c"],
  },
};

/** What can fill a page with its color: a season, one type of clothes in it, or one of the two places that belong to none. */
export type TypeGround = `${Season}-${ItemType}`;
export type Ground = Season | TypeGround | "outfits" | "closet";

/** Every type of clothes stands on its own color out of the sky of its season. */
export const TYPE_GROUNDS: Record<Season, Record<ItemType, string>> = {
  spring: { top: "#8dbcf8", bottom: "#ffeecb", outerwear: "#b0abf2", shoes: "#f783ad", accessory: "#ffc4c6" },
  summer: { top: "#86c0ec", bottom: "#e6b437", outerwear: "#e3f0ee", shoes: "#4a9be4", accessory: "#faea96" },
  autumn: { top: "#f0a35c", bottom: "#f27a37", outerwear: "#a9bbdd", shoes: "#f0c08c", accessory: "#b0aee8" },
  winter: { top: "#bfdcf0", bottom: "#5ea9e6", outerwear: "#e6e8f3", shoes: "#24599f", accessory: "#8fc3ec" },
};

export const typeGround = (season: Season, type: ItemType): TypeGround => `${season}-${type}`;

const distance = (a: string, b: string) => Math.hypot(...hexToLab(a).map((v, i) => v - hexToLab(b)[i]!));

/** From the far end of the season's colors to the color of the page. */
function waveTo(season: Season, end: string) {
  const colors = SKIES[season].wave;
  const far = distance(colors[0]!, end) > distance(colors.at(-1)!, end) ? colors : [...colors].reverse();
  return [...far.slice(0, COLORS_PER_SKY - 1), end];
}

export const COLORS_PER_SKY = 5;

/** The waves that open these pages, from the soft crest to the color the page keeps. */
export const WAVES: Record<Ground, readonly string[]> = {
  spring: SKIES.spring.wave,
  summer: SKIES.summer.wave,
  autumn: SKIES.autumn.wave,
  winter: SKIES.winter.wave,
  // An evening out, ending in lilac.
  outfits: ["#6674e2", "#98a6f6", "#f8d8e6", "#dcc4f7", "#c9b8f6"],
  // Fresh leaves, ending in mint.
  closet: ["#2c8f96", "#6cc4ba", "#f2f1cc", "#c6e5b8", "#a5dab8"],
  ...Object.fromEntries(SEASONS.flatMap((season) => ITEM_TYPES.map((type) => [typeGround(season, type), waveTo(season, TYPE_GROUNDS[season][type])]))) as Record<TypeGround, string[]>,
};

/** Same as in styles/tokens.css, where these grounds get --paper as their text color. */
export const hasLightText = (ground: Ground) => ground === "autumn" || ground === "winter" || ground === "winter-shoes";

export const colorOf = (ground: Ground) => WAVES[ground].at(-1)!;

/** A wave to slide up behind one piece: its crest dissolves, the lower third is the color that stays. */
export const waveGradient = (ground: Ground) => `linear-gradient(in oklab to bottom, transparent, ${WAVES[ground].map((color, i) => `${color} ${14 + i * 13}%`).join(", ")})`;

/** The color behind a piece while it is pointed at: another one of the same season, and never one that swallows the piece. */
export function groundBehind(season: Season, type: ItemType, color: string, index: number): TypeGround {
  const others = ITEM_TYPES.filter((other) => other !== type);
  const clear = others.filter((other) => distance(TYPE_GROUNDS[season][other], color) > 0.2);
  const from = clear.length > 0 ? clear : others;
  return typeGround(season, from[index % from.length]!);
}

export function hexToLab(hex: string): Lab {
  const value = parseInt(hex.slice(1), 16);
  return rgbToLab(value >> 16, (value >> 8) & 255, value & 255);
}

/** The sky without grain, for browsers that cannot paint it. */
export const skyGradient = (season: Season) => `linear-gradient(in oklab to bottom, ${SKIES[season].colors.map(({ hex, at }) => `${hex} ${at * 100}%`).join(", ")})`;

/**
 * Decides which painted sheet goes to which place on a new screen. A sheet
 * keeps its season; a lone sheet changes color instead of being replaced.
 * Returns for each place the index of its sheet, or -1 for a new one.
 */
export function matchSheets(sheets: readonly { season: Season; leaving: boolean }[], places: readonly Season[]): number[] {
  const taken = new Set<number>();
  const present = sheets.flatMap((sheet, i) => (sheet.leaving ? [] : [i]));
  return places.map((season) => {
    let match = sheets.findIndex((sheet, i) => sheet.season === season && !taken.has(i));
    if (match < 0 && places.length === 1 && present.length === 1) match = present[0]!;
    if (match >= 0) taken.add(match);
    return match;
  });
}
