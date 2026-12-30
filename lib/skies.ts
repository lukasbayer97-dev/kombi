import type { Season } from "./data/types";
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
    wave: ["#a5a3e2", "#c5301c", "#ee6a24", "#f28a48", "#f0a35c"],
  },
  // Night that clears towards snow.
  winter: {
    line: "Light on snow",
    colors: [{ hex: "#070d30", at: 0 }, { hex: "#123a8a", at: 0.3 }, { hex: "#4a9ade", at: 0.56 }, { hex: "#bfdcf0", at: 0.8 }, { hex: "#e6e8f3", at: 1 }],
    // Out of the night into clear ice.
    wave: ["#123a8a", "#24599f", "#4a9ade", "#e6e8f3", "#8fc3ec"],
  },
};

/** What can fill a page with its color: a season, or one of the two places that belong to none. */
export type Ground = Season | "outfits" | "closet";

/** Other colors out of the same sky, for a square that is pointed at. */
export const ACCENTS: Record<Season, readonly string[]> = {
  spring: ["#8dbcf8", "#ffeecb", "#b0abf2"],
  summer: ["#86c0ec", "#e6b437", "#e3f0ee", "#4a9be4"],
  autumn: ["#f27a37", "#a9bbdd", "#f6d3a8", "#b0aee8"],
  winter: ["#e6e8f3", "#4a9be4", "#24599f"],
};

const distance = (a: string, b: string) => Math.hypot(...hexToLab(a).map((v, i) => v - hexToLab(b)[i]!));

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
};

/** Text on a dark accent is light. */
export const needsLightText = (accent: string) => hexToLab(accent)[0] < 0.55;

export const colorOf = (ground: Ground) => WAVES[ground].at(-1)!;

/** What a square needs to change its color, see .kombi-cell in app/globals.css. */
export function cellColors(season: Season, accent: string) {
  const text = needsLightText(accent) ? "var(--paper)" : "var(--ink)";
  return { "--cell-wave": waveGradient(season, accent), "--cell-text": text, "--cell-quiet": `color-mix(in oklab, ${text} 86%, ${accent})` };
}

/** A wave to slide up behind one piece: its crest dissolves, the lower third is the accent that stays. */
export function waveGradient(season: Season, accent: string) {
  const colors = SKIES[season].wave;
  const far = distance(colors[0]!, accent) > distance(colors.at(-1)!, accent) ? colors : [...colors].reverse();
  return `linear-gradient(in oklab to bottom, transparent, ${[...far.slice(0, COLORS_PER_SKY - 1), accent].map((color, i) => `${color} ${14 + i * 13}%`).join(", ")})`;
}

/** The color behind a piece or an outfit while it is pointed at: one of its season, and never one that swallows a piece. */
export function accentBehind(season: Season, colors: readonly string[], index: number): string {
  const gap = (accent: string) => Math.min(...colors.map((color) => distance(accent, color)));
  const clear = ACCENTS[season].filter((accent) => gap(accent) > 0.2);
  // With many colors at once there may be none, then the one furthest from all of them.
  return clear[index % clear.length] ?? ACCENTS[season].reduce((a, b) => (gap(b) > gap(a) ? b : a));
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
