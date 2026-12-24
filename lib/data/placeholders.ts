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

/** Sample closet in natural fabric colors, shown until real clothes are added. */
export const PLACEHOLDER_ITEMS: Omit<Item, "createdAt">[] = [
  piece("white-tee", "White T-shirt", "top", "t-shirt", "#f1eee6", 2, 1, ALL),
  piece("printed-tee", "Printed T-shirt", "top", "t-shirt", "#3a3b3d", 1, 1, WARM, { pattern: "printed", secondaryColor: "#e4dfd3" }),
  piece("breton", "Breton long sleeve", "top", "long-sleeve", "#e9e4d8", 2, 2, NOT_WINTER, { pattern: "striped", secondaryColor: "#2c3a4f" }),
  piece("oxford", "Oxford shirt", "top", "shirt", "#b9cad8", 3, 2, ALL),
  piece("linen-shirt", "Linen shirt", "top", "shirt", "#d9cdb8", 3, 1, WARM),
  piece("flannel", "Checked flannel shirt", "top", "shirt", "#7b4a3a", 2, 3, COOL, { pattern: "checked", secondaryColor: "#d8c7a8" }),
  piece("oatmeal-knit", "Oatmeal wool knit", "top", "knit", "#cfc1a9", 3, 4, COOL),
  piece("charcoal-knit", "Charcoal merino knit", "top", "knit", "#45464a", 4, 3, NOT_SUMMER),
  piece("grey-hoodie", "Heather hoodie", "top", "hoodie", "#a3a4a3", 1, 3, NOT_SUMMER),

  piece("indigo-jeans", "Indigo jeans", "bottom", "jeans", "#34435a", 2, 3, ALL),
  piece("stone-chinos", "Stone chinos", "bottom", "chinos", "#c4b594", 3, 2, NOT_WINTER),
  piece("olive-chinos", "Olive chinos", "bottom", "chinos", "#5f6148", 3, 3, MILD),
  piece("wool-trousers", "Grey wool trousers", "bottom", "trousers", "#6c6d70", 4, 4, COOL),
  piece("linen-shorts", "Linen shorts", "bottom", "shorts", "#d6c8ad", 2, 1, ["summer"]),
  piece("navy-shorts", "Navy cotton shorts", "bottom", "shorts", "#2f3b4f", 2, 1, WARM),

  piece("linen-overshirt", "Linen overshirt", "outerwear", "overshirt", "#a59a7f", 3, 2, NOT_WINTER),
  piece("denim-jacket", "Denim jacket", "outerwear", "jacket", "#5b7089", 2, 3, MILD),
  piece("camel-coat", "Camel wool coat", "outerwear", "coat", "#b08c5f", 4, 5, COOL),
  piece("navy-coat", "Navy wool coat", "outerwear", "coat", "#28313f", 4, 5, ["winter"]),

  piece("white-sneakers", "White leather sneakers", "shoes", "sneakers", "#efede7", 2, 2, NOT_WINTER),
  piece("suede-loafers", "Suede loafers", "shoes", "loafers", "#7a5a40", 4, 2, NOT_WINTER),
  piece("leather-boots", "Brown leather boots", "shoes", "boots", "#4c3526", 3, 4, COOL),

  piece("wool-scarf", "Checked wool scarf", "accessory", "scarf", "#8a8478", 3, 4, COOL, { pattern: "checked", secondaryColor: "#3f3b38" }),
  piece("cotton-cap", "Navy cotton cap", "accessory", "cap", "#313c4d", 1, 1, WARM),
  piece("leather-belt", "Leather belt", "accessory", "belt", "#5a3d2a", 3, 1, ALL),
  piece("canvas-tote", "Canvas tote", "accessory", "bag", "#ded3bd", 2, 1, NOT_WINTER),
];
