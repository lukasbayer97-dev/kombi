import type { Item, Season, Subtype } from "@/lib/data/types";
import { toOklch } from "@/lib/oklab";
import { harmony, type Harmony } from "./color";
import { ENGINE } from "./config";

type Rule = keyof typeof ENGINE.weights;

export interface Verdict {
  /** 0 to 100. */
  score: number;
  /** One short sentence for the rule that decided the score. */
  reason: string;
  /** Each rule from 0 to 1. */
  parts: Record<Rule, number>;
}

interface Part { value: number; good: string | null; bad: string }

const NOUNS: Record<Subtype, string> = {
  "t-shirt": "T-shirt", "long-sleeve": "long sleeve", shirt: "shirt", knit: "knit", hoodie: "hoodie",
  jeans: "jeans", chinos: "chinos", trousers: "trousers", shorts: "shorts",
  overshirt: "overshirt", jacket: "jacket", coat: "coat",
  sneakers: "sneakers", loafers: "loafers", boots: "boots",
  scarf: "scarf", cap: "cap", belt: "belt", bag: "bag",
};
const the = (item: Item) => `the ${NOUNS[item.subtype]}`;
const isBold = (item: Item) => item.pattern !== "solid";
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** How well a piece fits the outfit chosen so far. */
export function scoreItem(item: Item, outfit: Item[], season: Season): Verdict {
  const parts: Record<Rule, Part> = {
    color: colorPart(item, outfit),
    formality: formalityPart(item, outfit),
    warmth: warmthPart(item, outfit, season),
    pattern: patternPart(item, outfit),
  };
  const rules = Object.keys(ENGINE.weights) as Rule[];
  let score = rules.reduce((sum, rule) => sum + ENGINE.weights[rule] * parts[rule].value, 0);
  const tooManyPatterns = isBold(item) && outfit.some(isBold);
  if (tooManyPatterns) score = Math.min(score, ENGINE.pattern.cap);
  score = Math.round(score);

  return {
    score,
    reason: reasonFor(rules, parts, score, tooManyPatterns),
    parts: { color: parts.color.value, formality: parts.formality.value, warmth: parts.warmth.value, pattern: parts.pattern.value },
  };
}

function reasonFor(rules: Rule[], parts: Record<Rule, Part>, score: number, tooManyPatterns: boolean) {
  if (tooManyPatterns) return parts.pattern.bad;
  // A good total can hide a rule that clearly failed. Say so instead of praising the rest.
  const failed = rules.some((rule) => parts[rule].value < ENGINE.failedRule);
  return failed || score < ENGINE.goodScore ? weakest(rules, parts) : strongest(rules, parts);
}

/** The rule that lifts the score most above an average match. */
function strongest(rules: Rule[], parts: Record<Rule, Part>) {
  const lift = (rule: Rule) => (parts[rule].good === null ? -Infinity : ENGINE.weights[rule] * (parts[rule].value - 0.7));
  const best = rules.reduce((a, b) => (lift(b) > lift(a) ? b : a));
  // Nothing stands out, so there is nothing to praise.
  return lift(best) < 0 ? weakest(rules, parts) : (parts[best].good ?? weakest(rules, parts));
}

/** The rule that costs the most points. */
function weakest(rules: Rule[], parts: Record<Rule, Part>) {
  const loss = (rule: Rule) => ENGINE.weights[rule] * (1 - parts[rule].value);
  return parts[rules.reduce((a, b) => (loss(b) > loss(a) ? b : a))].bad;
}

function colorPart(item: Item, outfit: Item[]): Part {
  if (outfit.length === 0) return { value: 1, good: null, bad: "" };
  const pairs = outfit.map((other) => ({ other, ...pairHarmony(item, other) }));
  const worst = pairs.reduce((a, b) => (b.value < a.value ? b : a));
  const best = pairs.reduce((a, b) => (b.value > a.value ? b : a));
  const mean = pairs.reduce((sum, { value }) => sum + value, 0) / pairs.length;
  // One clash spoils an outfit, so the worst pair counts as much as the average.
  return { value: (mean + worst.value) / 2, good: colorReason(item, best.other, best), bad: colorReason(item, worst.other, worst) };
}

function pairHarmony(a: Item, b: Item): Harmony {
  const main = harmony(a.color, b.color);
  const extra: number[] = [];
  if (isBold(a) && a.secondaryColor) extra.push(harmony(a.secondaryColor, b.color).value);
  if (isBold(b) && b.secondaryColor) extra.push(harmony(a.color, b.secondaryColor).value);
  if (extra.length === 0) return main;
  const share = ENGINE.color.secondaryShare;
  return { ...main, value: main.value * (1 - share) + (extra.reduce((sum, v) => sum + v, 0) / extra.length) * share };
}

function colorReason(item: Item, other: Item, { relation }: Harmony) {
  const mine = toOklch(item.color);
  const theirs = toOklch(other.color);
  switch (relation) {
    case "contrast": return `${mine.lightness > theirs.lightness ? "Light" : "Dark"} against ${the(other)}`;
    case "tone": return `Same quiet tone as ${the(other)}`;
    case "neutral": return mine.chroma < theirs.chroma ? `Neutral next to the color of ${the(other)}` : `Adds color to ${the(other)}`;
    case "tonal": return `Same color family as ${the(other)}`;
    case "analogous": return `Close in color to ${the(other)}`;
    case "complementary": return `Opposite color to ${the(other)}`;
    case "loud": return `Too much strong color with ${the(other)}`;
    case "clash": return `Its color clashes with ${the(other)}`;
  }
}

function formalityPart(item: Item, outfit: Item[]): Part {
  if (outfit.length === 0) return { value: 1, good: null, bad: "" };
  const gap = (other: Item) => Math.abs(item.formality - other.formality);
  const far = outfit.reduce((a, b) => (gap(b) > gap(a) ? b : a));
  const near = outfit.reduce((a, b) => (gap(b) < gap(a) ? b : a));
  return {
    value: ENGINE.formality[gap(far)] ?? 0,
    good: gap(near) === 0 ? `Just as ${item.formality <= 2 ? "casual" : "smart"} as ${the(near)}` : null,
    bad: `Much ${item.formality > far.formality ? "smarter" : "more casual"} than ${the(far)}`,
  };
}

function warmthPart(item: Item, outfit: Item[], season: Season): Part {
  const { ideal, slack, ignore } = ENGINE.warmth;
  const good = `Right warmth for ${season}`;
  const counted = [...outfit, item].filter(({ subtype }) => !ignore.includes(subtype));
  if (counted.length === 0 || ignore.includes(item.subtype)) return { value: 1, good: null, bad: good };
  const off = counted.reduce((sum, piece) => sum + piece.warmth - ideal[season][piece.type], 0);
  return {
    value: clamp(1 - Math.max(0, Math.abs(off) - slack) / (counted.length + 1)),
    good,
    bad: `${off > 0 ? "Too warm" : "Too light"} for ${season}`,
  };
}

function patternPart(item: Item, outfit: Item[]): Part {
  const bold = outfit.find(isBold);
  if (isBold(item)) {
    return bold
      ? { value: ENGINE.pattern.second, good: null, bad: `Two patterns, together with ${the(bold)}` }
      : { value: 1, good: outfit.length > 0 ? "The one pattern in a plain outfit" : null, bad: "" };
  }
  return { value: 1, good: bold ? `Plain, so ${the(bold)} can stand out` : null, bad: "" };
}
