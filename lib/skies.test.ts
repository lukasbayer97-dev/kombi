import { describe, expect, it } from "vitest";
import { SEASONS, type Season } from "./data/types";
import { COLORS_PER_SKY, matchSheets, SKIES } from "./skies";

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
