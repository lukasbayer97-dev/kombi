import { describe, expect, it } from "vitest";
import { PLACEHOLDER_ITEMS } from "@/lib/data/placeholders";
import { SEASONS, type Item } from "@/lib/data/types";
import { harmony, isNeutral } from "./color";
import { ENGINE } from "./config";
import { scoreItem } from "./score";
import { isComplete, nextType, shuffle, suggest } from "./suggest";

let n = 0;
const make = (over: Partial<Item> = {}): Item => ({
  id: `i${n++}`, name: "Piece", createdAt: 0, type: "top", subtype: "shirt", color: "#ffffff", pattern: "solid", formality: 3, warmth: 2, seasons: [...SEASONS], ...over,
});
const bottom = (over: Partial<Item> = {}) => make({ type: "bottom", subtype: "chinos", color: "#2f3b4f", ...over });
const closet: Item[] = PLACEHOLDER_ITEMS.map((item) => ({ ...item, createdAt: 0 }));
const sample = (slug: string) => closet.find(({ id }) => id === `placeholder-${slug}`)!;

describe("weights", () => {
  it("add up to 100", () => {
    expect(Object.values(ENGINE.weights).reduce<number>((a, b) => a + b, 0)).toBe(100);
  });
});

describe("color", () => {
  it.each([["white", "#ffffff"], ["black", "#111111"], ["gray", "#808080"], ["navy", "#2f3b4f"], ["beige", "#d6c8ad"]])("%s is neutral", (_, hex) => {
    expect(isNeutral(hex)).toBe(true);
  });

  it("names the relation", () => {
    expect(harmony("#ffffff", "#111111").relation).toBe("contrast");
    expect(harmony("#ffffff", "#cc2222").relation).toBe("neutral");
    expect(harmony("#7b4a3a", "#b0705a").relation).toBe("tonal");
    expect(harmony("#d02020", "#20a040").relation).toBe("clash");
  });

  it("neutrals go with everything", () => {
    for (const color of ["#d02020", "#20a040", "#2040d0", "#e0b020", "#808080"]) expect(harmony("#f5f5f5", color).value).toBeGreaterThanOrEqual(0.8);
  });

  it("rewards related and opposite colors over a clash", () => {
    const base = "#8a5a48";
    const clash = harmony(base, "#5a8a48").value;
    for (const friend of ["#b08070", "#8a6e3c", "#48808a"]) expect(harmony(base, friend).value).toBeGreaterThan(clash);
  });

  it("penalizes two saturated colors, even related ones", () => {
    expect(harmony("#d02020", "#e03010").value).toBeLessThan(harmony("#8a5a48", "#a06a55").value);
    expect(harmony("#d02020", "#2050e0").value).toBeLessThan(0.5);
  });

  it("is the same both ways", () => {
    expect(harmony("#b08c5f", "#5b7089")).toEqual(harmony("#5b7089", "#b08c5f"));
  });
});

describe("scoreItem", () => {
  it("stays between 0 and 100", () => {
    for (const a of closet) for (const b of closet) for (const season of SEASONS) {
      const { score, reason } = scoreItem(a, [b], season);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
      expect(reason).not.toBe("");
    }
  });

  it("penalizes formality gaps above one step, and more as they grow", () => {
    const value = (formality: Item["formality"]) => scoreItem(make({ formality: 1 }), [bottom({ formality })], "spring").parts.formality;
    expect(value(2)).toBeGreaterThanOrEqual(0.9);
    expect(value(3)).toBeLessThan(0.5);
    expect(value(4)).toBeLessThan(value(3));
    expect(value(5)).toBeLessThan(value(4));
  });

  it("allows one bold pattern, never two", () => {
    const striped = make({ pattern: "striped" });
    expect(scoreItem(striped, [bottom()], "spring").parts.pattern).toBe(1);
    const two = scoreItem(striped, [bottom({ pattern: "checked" })], "spring");
    expect(two.score).toBeLessThan(ENGINE.goodScore);
    expect(two.reason).toBe("Two patterns, together with the chinos");
  });

  it("judges warmth on the total, so a warm piece can make up for a light one", () => {
    const shoes = make({ type: "shoes", subtype: "boots", warmth: 4 });
    const warmth = (top: Item["warmth"], legs: Item["warmth"]) => scoreItem(make({ warmth: top }), [bottom({ warmth: legs }), shoes], "winter").parts.warmth;
    expect(warmth(5, 3)).toBe(1);
    expect(warmth(1, 1)).toBeLessThan(0.5);
  });

  it("does not call a belt too light for winter", () => {
    const belt = make({ type: "accessory", subtype: "belt", warmth: 1 });
    expect(scoreItem(belt, [bottom({ warmth: 4 })], "winter").parts.warmth).toBe(1);
  });

  it("gives the reason that decided the score", () => {
    const hot = scoreItem(make({ warmth: 5, formality: 1, color: "#d02020" }), [bottom({ warmth: 5, formality: 1, color: "#20a040" })], "summer");
    expect(hot.reason).toBe("Its color clashes with the chinos");
    const loafers = scoreItem(sample("suede-loafers"), [sample("printed-tee")], "summer");
    expect(loafers.score).toBeGreaterThan(ENGINE.goodScore);
    expect(loafers.reason).toBe("Much smarter than the T-shirt");
    expect(scoreItem(make({ formality: 3 }), [bottom({ pattern: "checked", formality: 2 })], "spring").reason).toMatch(/Plain|Light/);
  });

  it("never praises a rule that went badly", () => {
    for (const a of closet) for (const b of closet) {
      const { reason, parts } = scoreItem(a, [b], "winter");
      if (reason.startsWith("Right warmth")) expect(parts.warmth).toBeGreaterThanOrEqual(0.7);
      if (reason.startsWith("Just as")) expect(parts.formality).toBe(1);
    }
  });
});

describe("suggest", () => {
  it("never offers a piece from another season", () => {
    for (const season of SEASONS) for (const type of ["top", "bottom", "outerwear", "shoes", "accessory"] as const) {
      expect(suggest(closet, [sample("oxford")], season, type).list.every(({ item }) => item.seasons.includes(season))).toBe(true);
    }
  });

  it("puts the best match first", () => {
    const scores = suggest(closet, [sample("oxford")], "autumn", "bottom").list.map(({ score }) => score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("ranks against the whole outfit", () => {
    const red = make({ id: "red", color: "#c03030" });
    const white = make({ id: "white" });
    const jeans = bottom();
    const alone = suggest([red, white], [jeans], "spring", "top").list.find(({ item }) => item.id === "red")!.score;
    const withGreen = suggest([red, white], [jeans, make({ type: "shoes", subtype: "sneakers", color: "#209040" })], "spring", "top").list.find(({ item }) => item.id === "red")!.score;
    expect(withGreen).toBeLessThan(alone);
  });

  it("swapping leaves out the piece itself, in the score and in the list", () => {
    const flannel = sample("flannel");
    const { list } = suggest(closet, [flannel, sample("indigo-jeans")], "winter", "top");
    expect(list.map(({ item }) => item.id)).not.toContain(flannel.id);
    expect(list.some(({ reason }) => reason.includes("Two patterns"))).toBe(false);
  });

  it("says when nothing matches well and shows the closest", () => {
    const bad = Array.from({ length: 8 }, () => bottom({ pattern: "printed", secondaryColor: "#ffffff" }));
    const result = suggest(bad, [make({ pattern: "striped" })], "spring", "bottom");
    expect(result.matches).toBe(false);
    expect(result.list).toHaveLength(ENGINE.closestCount);
    expect(suggest([], [make()], "spring", "bottom")).toEqual({ list: [], matches: false });
  });
});

describe("building an outfit", () => {
  it("asks for the essentials first", () => {
    expect(nextType([bottom()])).toBe("top");
    expect(nextType([make(), bottom()])).toBe("shoes");
    expect(nextType([make(), bottom(), sample("leather-boots")])).toBe("outerwear");
  });

  it("is complete with top, bottom and shoes, or what the closet has", () => {
    const [top, legs, shoes] = [make(), bottom(), make({ type: "shoes", subtype: "boots" })];
    expect(isComplete([top, legs, shoes], [top, legs], "spring")).toBe(false);
    expect(isComplete([top, legs, shoes], [top, legs, shoes], "spring")).toBe(true);
    expect(isComplete([top, legs], [top, legs], "spring")).toBe(true);
    expect(isComplete([top], [top], "spring")).toBe(false);
  });

  it("shuffles around the first piece", () => {
    const base = sample("oxford");
    for (const roll of [0, 0.3, 0.6, 0.999]) {
      const outfit = shuffle(closet, [base], "autumn", () => roll);
      expect(outfit[0]).toBe(base);
      expect(outfit.map(({ type }) => type)).toEqual(["top", "bottom", "shoes"]);
      expect(outfit.filter(({ pattern }) => pattern !== "solid").length).toBeLessThanOrEqual(1);
    }
    expect(shuffle(closet, [], "autumn")).toEqual([]);
  });

  it("brings something new when it can", () => {
    const first = shuffle(closet, [sample("oxford")], "autumn", () => 0);
    const second = shuffle(closet, first, "autumn", () => 0);
    expect(second[1]!.id).not.toBe(first[1]!.id);
  });
});
