import { labToHex, rgbToLab, toOklch, type Lab } from "@/lib/oklab";

/** Folds and shadows change the lightness of one fabric, so it counts less. */
const distance = (a: Lab, b: Lab) => Math.hypot((a[0] - b[0]) * 0.6, a[1] - b[1], a[2] - b[2]);

const SAME_FABRIC = 0.075;
const OTHER_COLOR = 0.13;
const MIN_SECOND_SHARE = 0.12;

/** Finds the main color of a cut-out, and a second one if there is enough of it. */
export function detectColors(pixels: Uint8ClampedArray | Uint8Array): { main: string; second?: string } | null {
  const colors: Lab[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]! > 220) colors.push(rgbToLab(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!));
  }
  if (colors.length === 0) return null;

  const main = largestGroup(colors);
  const rest = colors.filter((color) => distance(color, main.color) > OTHER_COLOR);
  const second = rest.length / colors.length >= MIN_SECOND_SHARE ? largestGroup(rest) : null;
  return { main: labToHex(main.color), second: second && second.size / colors.length >= MIN_SECOND_SHARE * 0.6 ? labToHex(second.color) : undefined };
}

function largestGroup(colors: Lab[]) {
  const bins = new Map<string, Lab[]>();
  for (const color of colors) {
    const key = `${Math.round(color[0] / 0.08)},${Math.round(color[1] / 0.03)},${Math.round(color[2] / 0.03)}`;
    const bin = bins.get(key);
    if (bin) bin.push(color);
    else bins.set(key, [color]);
  }
  // Shading spreads one fabric over many bins, so grow the group around each
  // of the fullest ones and keep the largest.
  const seeds = [...bins.values()].sort((x, y) => y.length - x.length).slice(0, 8);
  return seeds.map((seed) => grow(colors, average(seed))).reduce((x, y) => (y.size > x.size ? y : x));
}

function grow(colors: Lab[], center: Lab) {
  let size = 0;
  for (let round = 0; round < 3; round++) {
    const group = colors.filter((color) => distance(color, center) <= SAME_FABRIC);
    if (group.length === 0) break;
    size = group.length;
    center = average(group);
  }
  return { color: center, size };
}

function average(colors: Lab[]): Lab {
  const sum = colors.reduce<Lab>((total, color) => [total[0] + color[0], total[1] + color[1], total[2] + color[2]], [0, 0, 0]);
  return [sum[0] / colors.length, sum[1] / colors.length, sum[2] / colors.length];
}

/** An everyday name, used to suggest what to call a piece. */
export function colorName(hex: string) {
  const { lightness: l, chroma: c, hue: h } = toOklch(hex);
  if (c < 0.022) return l > 0.92 ? "White" : l > 0.78 ? "Light grey" : l > 0.45 ? "Grey" : l > 0.3 ? "Charcoal" : "Black";
  if (l < 0.24) return "Black";
  const blueish = h >= 215 && h < 290;
  if (blueish) return l < 0.42 ? "Navy" : l > 0.75 ? "Light blue" : "Blue";
  if (h >= 40 && h < 115 && c < 0.12) {
    if (l > 0.93) return "Cream";
    if (l > 0.72) return "Beige";
    if (h >= 100 || (h >= 82 && l < 0.5)) return "Olive";
    return l > 0.6 ? "Camel" : "Brown";
  }
  if (h >= 95 && h < 135 && c < 0.12) return "Olive";
  if (h < 15 || h >= 345) return l > 0.7 ? "Pink" : c > 0.12 ? "Red" : "Burgundy";
  if (h < 40) return l > 0.75 ? "Pink" : c > 0.12 && l > 0.42 ? "Red" : l > 0.42 ? "Rust" : "Burgundy";
  if (h < 75) return "Orange";
  if (h < 115) return "Yellow";
  if (h < 170) return "Green";
  if (h < 215) return "Teal";
  return l > 0.65 ? "Lilac" : "Purple";
}
