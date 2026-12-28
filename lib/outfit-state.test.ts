import { describe, expect, it } from "vitest";
import { PLACEHOLDER_ITEMS } from "./data/placeholders";
import { readOutfit, readShown, sameOutfit, withPiece } from "./outfit-state";
import { routes } from "./routes";

const closet = PLACEHOLDER_ITEMS.map((item) => ({ ...item, createdAt: 0 }));
const id = (slug: string) => `placeholder-${slug}`;
const get = (slug: string) => closet.find((item) => item.id === id(slug))!;

describe("outfit in the address", () => {
  it("survives a round trip", () => {
    const url = new URL(routes.combine("autumn", [id("oxford"), id("olive-chinos")], "shoes"), "http://x");
    const outfit = readOutfit(closet, "autumn", url.searchParams.get("items"));
    expect(outfit.map((item) => item.name)).toEqual(["Dotted denim shirt", "Black jeans"]);
    expect(readShown(outfit, url.searchParams.get("show"))).toBe("shoes");
  });

  it("ignores unknown pieces, other seasons and doubles", () => {
    const param = ["gone", id("linen-shorts"), id("oxford"), id("printed-tee"), id("oxford")].join(",");
    expect(readOutfit(closet, "winter", param).map((item) => item.name)).toEqual(["Dotted denim shirt"]);
    expect(readOutfit(closet, "winter", null)).toEqual([]);
  });

  it("goes on with the next missing type", () => {
    expect(readShown([get("oxford")], null)).toBe("bottom");
    expect(readShown([get("oxford")], "nonsense")).toBe("bottom");
    expect(readShown([get("oxford")], "outfit")).toBe("outfit");
    expect(readShown(["oxford", "olive-chinos", "leather-boots", "camel-coat", "leather-belt"].map(get), null)).toBe("outfit");
  });
});

it("swaps in place, so the first piece stays the first", () => {
  const outfit = [get("oxford"), get("olive-chinos")];
  expect(withPiece(outfit, get("flannel")).map((item) => item.name)).toEqual(["Black T-shirt", "Black jeans"]);
  expect(withPiece(outfit, get("leather-boots"))).toHaveLength(3);
});

it("compares outfits without order", () => {
  expect(sameOutfit(["a", "b"], ["b", "a"])).toBe(true);
  expect(sameOutfit(["a", "b"], ["a"])).toBe(false);
});
