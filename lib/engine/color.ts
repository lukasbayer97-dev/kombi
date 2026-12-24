import { ENGINE } from "./config";

export type Relation = "contrast" | "tone" | "neutral" | "tonal" | "analogous" | "complementary" | "clash" | "loud";
export interface Harmony { value: number; relation: Relation }

const linear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);

/** Lightness 0 to 1, chroma from 0, hue in degrees. */
export function toOklch(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => linear(parseInt(hex.slice(at, at + 2), 16) / 255)) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    chroma: Math.hypot(a, bb),
    hue: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360,
  };
}

export const isNeutral = (hex: string) => toOklch(hex).chroma < ENGINE.color.neutralChroma;

/** How well two colors go together, 0 to 1. */
export function harmony(first: string, second: string): Harmony {
  const { values, ...limits } = ENGINE.color;
  const a = toOklch(first);
  const b = toOklch(second);
  const contrast = Math.abs(a.lightness - b.lightness) >= limits.contrast;
  const neutrals = [a, b].filter(({ chroma }) => chroma < limits.neutralChroma).length;

  if (neutrals === 2) return contrast ? { value: values.contrast, relation: "contrast" } : { value: values.tone, relation: "tone" };
  if (neutrals === 1) return { value: values.neutral, relation: "neutral" };

  const loud = Math.min(a.chroma, b.chroma) >= limits.saturatedChroma;
  const distance = Math.abs(a.hue - b.hue);
  const hue = Math.min(distance, 360 - distance);
  const result = byHue(hue, Math.min(a.chroma, b.chroma));
  if (!loud) return result;
  return { value: result.value * limits.saturatedPairFactor, relation: result.relation === "clash" ? "clash" : "loud" };
}

function byHue(hue: number, chroma: number): Harmony {
  const { values, tonalHue, analogousHue, complementaryHue, neutralChroma, saturatedChroma } = ENGINE.color;
  if (hue <= tonalHue) return { value: values.tonal, relation: "tonal" };
  if (hue <= analogousHue) return { value: values.analogous, relation: "analogous" };
  if (hue >= complementaryHue) return { value: values.complementary, relation: "complementary" };
  // Muted colors clash less than strong ones.
  const strength = Math.min(1, (chroma - neutralChroma) / (saturatedChroma - neutralChroma));
  return { value: values.clashMuted + (values.clashStrong - values.clashMuted) * strength, relation: "clash" };
}
