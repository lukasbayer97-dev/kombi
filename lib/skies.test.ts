import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEASONS, type Season } from "./data/types";
import { accentBehind, ACCENTS, COLORS_PER_SKY, hexToLab, matchSheets, needsLightText, SKIES, WAVES, type Ground } from "./skies";

const sheet = (season: Season, leaving = false) => ({ season, leaving });

describe("skies", () => {
  it("runs every sky from the top to the horizon", () => {
    for (const season of SEASONS) {
      const at = SKIES[season].colors.map((color) => color.at);
      expect(at).toHaveLength(COLORS_PER_SKY);
      expect([at[0], at.at(-1)]).toEqual([0, 1]);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  });

  it("lands every wave on the color of its page, with readable text", () => {
    const tokens = readFileSync("styles/tokens.css", "utf8");
    const token = (name: string) => tokens.match(new RegExp(`--${name}: (#\\w{6})`))![1]!;
    // Luminance of a mix in OKLab, as the browser makes it for secondary text.
    const light = (hex: string, over = hex, part = 1) => {
      const [l, a, b] = hexToLab(hex).map((v, i) => v * part + hexToLab(over)[i]! * (1 - part)) as [number, number, number];
      const [x, y, z] = [(l + 0.3963377774 * a + 0.2158037573 * b) ** 3, (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, (l - 0.0894841775 * a - 1.291485548 * b) ** 3];
      return 0.2126 * (4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z) + 0.7152 * (-1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z) + 0.0722 * (-0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z);
    };
    for (const name of Object.keys(WAVES) as Ground[]) {
      const ground = token(`ground-${name}`);
      expect(WAVES[name]).toHaveLength(COLORS_PER_SKY);
      expect(WAVES[name].at(-1)).toBe(ground);
    }
    const all = [...(Object.keys(WAVES) as Ground[]).map((name) => token(`ground-${name}`)), ...SEASONS.flatMap((season) => ACCENTS[season])];
    for (const ground of all) {
      const text = token(needsLightText(ground) ? "paper" : "ink");
      const [low, high] = [light(ground), light(text, ground, 0.86)].sort((a, b) => a - b) as [number, number];
      expect((high + 0.05) / (low + 0.05), ground).toBeGreaterThan(4.5);
    }
  });

  it("gives a piece another color of its season when pointed at", () => {
    const behind = (season: Season, color: string) => new Set(Array.from({ length: 8 }, (_, i) => accentBehind(season, [color], i)));
    expect(behind("autumn", "#1c1c1e")).toEqual(new Set(ACCENTS.autumn));
    // Every piece of an outfit stays visible.
    expect(accentBehind("winter", ["#22304f", "#4a9be4", "#1c1c1e"], 1)).toBe("#e6e8f3");
    // A navy coat never disappears in the night.
    expect(behind("winter", "#22304f")).not.toContain("#24599f");
  });

  it("carries the chosen season to the next screen", () => {
    expect(matchSheets(SEASONS.map((season) => sheet(season)), ["autumn"])).toEqual([2]);
  });

  it("recolors a lone sheet when the season changes", () => {
    expect(matchSheets([sheet("spring")], ["winter"])).toEqual([0]);
  });

  it("goes back to four sheets with the current one in its place", () => {
    expect(matchSheets([sheet("autumn")], SEASONS)).toEqual([-1, -1, 0, -1]);
  });

  it("does not recolor a sheet that is already leaving", () => {
    expect(matchSheets([sheet("spring", true)], ["winter"])).toEqual([-1]);
  });
});
