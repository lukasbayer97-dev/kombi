import type { Item, Level, Pattern, Season, Subtype, ItemType } from "./types";

const ALL: Season[] = ["spring", "summer", "autumn", "winter"];
const MILD: Season[] = ["spring", "autumn"];
const WARM: Season[] = ["spring", "summer"];
const COOL: Season[] = ["autumn", "winter"];
const NOT_SUMMER: Season[] = ["spring", "autumn", "winter"];
const NOT_WINTER: Season[] = ["spring", "summer", "autumn"];

function piece(
  slug: string,
  name: string,
  type: ItemType,
  subtype: Subtype,
  color: string,
  formality: Level,
  warmth: Level,
  seasons: Season[],
  look: { pattern?: Pattern; secondaryColor?: string } = {},
): Omit<Item, "createdAt"> {
  return { id: `placeholder-${slug}`, name, type, subtype, color, formality, warmth, seasons, pattern: "solid", ...look, placeholder: true };
}

/** Sample closet, shown until real clothes are added. The ids are older than the photos in public/samples, so some name another piece. */
export const PLACEHOLDER_ITEMS: Omit<Item, "createdAt">[] = [
  piece("white-tee", "White T-shirt", "top", "t-shirt", "#eeedeb", 2, 1, ALL),
  piece("printed-tee", "Printed T-shirt", "top", "t-shirt", "#c8bcb5", 1, 1, WARM, { pattern: "printed", secondaryColor: "#2a47a8" }),
  piece("breton", "Striped cotton blouse", "top", "long-sleeve", "#e4e3e6", 3, 2, NOT_WINTER, { pattern: "striped", secondaryColor: "#8f8c90" }),
  piece("oxford", "Dotted denim shirt", "top", "shirt", "#4a657c", 3, 2, ALL, { pattern: "printed", secondaryColor: "#dfe6ec" }),
  piece("linen-shirt", "Light blue T-shirt", "top", "t-shirt", "#9eb3c6", 2, 1, WARM),
  piece("flannel", "Black T-shirt", "top", "t-shirt", "#141414", 2, 1, ALL),
  piece("oatmeal-knit", "Lilac chunky knit", "top", "knit", "#b983b7", 2, 5, COOL),
  piece("charcoal-knit", "Rust wool knit", "top", "knit", "#6e3424", 3, 4, NOT_SUMMER),
  piece("grey-hoodie", "White sweatshirt", "top", "long-sleeve", "#e9e7e5", 1, 3, NOT_SUMMER),

  piece("indigo-jeans", "Light blue jeans", "bottom", "jeans", "#8398b0", 2, 2, ALL),
  piece("stone-chinos", "Stone chinos", "bottom", "chinos", "#ac9a90", 3, 2, NOT_WINTER),
  piece("olive-chinos", "Black jeans", "bottom", "jeans", "#211d20", 2, 3, NOT_SUMMER),
  piece("wool-trousers", "Grey wool trousers", "bottom", "trousers", "#4a4c4f", 4, 4, COOL, { pattern: "checked", secondaryColor: "#8b8d90" }),
  piece("linen-shorts", "Denim shorts", "bottom", "shorts", "#b7cada", 1, 1, ["summer"]),
  piece("navy-shorts", "Black shorts", "bottom", "shorts", "#2e2627", 2, 1, WARM),

  piece("linen-overshirt", "Rust bomber jacket", "outerwear", "jacket", "#b06850", 2, 2, NOT_WINTER),
  piece("denim-jacket", "Dark denim jacket", "outerwear", "jacket", "#1f2c47", 2, 3, MILD),
  piece("camel-coat", "Camel blazer", "outerwear", "jacket", "#a98a6b", 4, 3, NOT_SUMMER),
  piece("navy-coat", "Olive parka", "outerwear", "coat", "#5a503e", 2, 5, COOL),

  piece("white-sneakers", "White leather sneakers", "shoes", "sneakers", "#dbdbdb", 2, 2, NOT_WINTER),
  piece("suede-loafers", "Suede loafers", "shoes", "loafers", "#8a5a2c", 4, 2, NOT_WINTER),
  piece("leather-boots", "Tan ankle boots", "shoes", "boots", "#8a5f3a", 3, 4, COOL),

  piece("wool-scarf", "Ribbed wool scarf", "accessory", "scarf", "#686d7e", 3, 4, COOL),
  piece("cotton-cap", "Washed grey cap", "accessory", "cap", "#54535c", 1, 1, WARM),
  piece("leather-belt", "Olive suede belt", "accessory", "belt", "#4b473b", 3, 1, ALL),
  piece("canvas-tote", "Canvas tote", "accessory", "bag", "#c9c6c1", 2, 1, NOT_WINTER),
];

const byId = new Map(PLACEHOLDER_ITEMS.map((item) => [item.id, item]));

/** The photo of a sample. A sample that someone turned into another piece has none, because the photo would no longer fit. */
export function samplePhoto({ id, subtype, color }: Item): string | undefined {
  const sample = byId.get(id);
  return sample && sample.subtype === subtype && sample.color === color ? `/samples/${id.replace("placeholder-", "")}.webp` : undefined;
}
