import { describe, expect, it } from "vitest";
import { ITEM_TYPES, SEASONS } from "./data/types";
import { depthOf, parseSeason, parseType, routes } from "./routes";
import { seasonOf } from "./seasons";

describe("seasonOf", () => {
  it.each([
    [2026, 1, 28, "winter"], [2026, 2, 1, "spring"], [2026, 4, 31, "spring"], [2026, 5, 1, "summer"],
    [2026, 7, 31, "summer"], [2026, 8, 1, "autumn"], [2026, 10, 30, "autumn"], [2026, 11, 1, "winter"], [2026, 0, 1, "winter"],
  ])("%i, month index %i, day %i is %s", (year, month, day, season) => {
    expect(seasonOf(new Date(year, month, day))).toBe(season);
  });
});

describe("routes", () => {
  it("reads back every address it builds", () => {
    for (const season of SEASONS) for (const type of ITEM_TYPES) {
      const [, first = "", second = ""] = routes.closet(season, type).split("/");
      expect(parseSeason(first)).toBe(season);
      expect(parseType(second)).toBe(type);
    }
  });

  it("rejects unknown addresses", () => {
    expect(parseSeason("monsoon")).toBeUndefined();
    expect(parseType("top")).toBeUndefined();
  });

  it("knows how deep a page is", () => {
    expect(["/", "/winter", "/winter/tops"].map(depthOf)).toEqual([0, 1, 2]);
    expect(["/add", "/items/a", "/winter/combine"].map(depthOf)).toEqual([3, 3, 3]);
  });
});
