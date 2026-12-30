import type { Item } from "@/lib/data/types";
import { toOklch } from "@/lib/oklab";
import { colorName } from "@/lib/photo/color";
import { ENGINE } from "./config";

export interface Palette {
  /** 0 to 1. */
  value: number;
  /** The idea behind the colors, in a few words. */
  idea: string;
}

/** What the colors of a whole outfit have in common. Pairs are judged in color.ts; this looks at all of them together. */
export function paletteOf(pieces: readonly Item[]): Palette {
  const { neutralChroma, saturatedChroma, contrast, tonalHue, analogousHue, complementaryHue } = ENGINE.color;
  const { values, loudFactor } = ENGINE.palette;
  const colors = pieces.map((piece) => ({ name: colorName(piece.color), ...toOklch(piece.color) }));
  const light = colors.map(({ lightness }) => lightness);
  const spread = Math.max(...light) - Math.min(...light) >= contrast * 1.5;
  const strong = colors.filter(({ chroma }) => chroma >= neutralChroma);
  const loud = colors.filter(({ chroma }) => chroma >= saturatedChroma).length;
  const judge = (value: number, idea: string): Palette => ({ value: loud > 1 ? value * loudFactor : value, idea });

  if (strong.length === 0) return spread ? judge(values.neutral, "Quiet neutrals, light against dark") : judge(values.flat, "Quiet neutrals, tone on tone");
  if (strong.length === 1) return judge(values.accent, `${strong[0]!.name} among quiet neutrals`);

  const gaps = strong.flatMap((a, i) => strong.slice(i + 1).map((b) => {
    const far = Math.abs(a.hue - b.hue);
    return Math.min(far, 360 - far);
  }));
  const names = [...new Set(strong.map(({ name }) => name))];
  const both = names.length === 1 ? names[0]! : sentence(names);
  if (gaps.every((gap) => gap <= tonalHue * 1.4)) return judge(values.tonal, `${both}, one color family`);
  if (gaps.every((gap) => gap <= analogousHue)) return judge(values.analogous, `${both}, close in color`);
  // Two families on opposite sides, and nothing in between.
  if (gaps.every((gap) => gap <= tonalHue * 1.4 || gap >= complementaryHue - 15)) return judge(values.complementary, `${both}, opposites that balance`);
  return judge(values.mixed, `${both} together`);
}

/** The colors of an outfit in words, the way it is worn: "Navy, white and brown". */
export const paletteName = (pieces: readonly Item[]) => sentence([...new Set(pieces.map(({ color }) => colorName(color)))].slice(0, 3));

function sentence(names: string[]) {
  const words = names.map((name, i) => (i === 0 ? name : name.toLowerCase()));
  return words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}
