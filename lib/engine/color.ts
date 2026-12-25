import { toOklch } from "@/lib/oklab";
import { ENGINE } from "./config";

export type Relation = "contrast" | "tone" | "neutral" | "tonal" | "analogous" | "complementary" | "clash" | "loud";
export interface Harmony { value: number; relation: Relation }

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
