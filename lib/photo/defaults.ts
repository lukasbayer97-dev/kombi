import type { Item, Level, Season, Subtype } from "@/lib/data/types";

type Defaults = Pick<Item, "formality" | "warmth" | "seasons">;

const of = (formality: Level, warmth: Level, ...seasons: Season[]): Defaults => ({ formality, warmth, seasons });

/** What a piece of this kind is usually like. Everything can be changed. */
export const SUBTYPE_DEFAULTS: Record<Subtype, Defaults> = {
  "t-shirt": of(2, 1, "spring", "summer", "autumn"),
  "long-sleeve": of(2, 2, "spring", "autumn", "winter"),
  shirt: of(3, 2, "spring", "summer", "autumn", "winter"),
  knit: of(3, 4, "autumn", "winter"),
  hoodie: of(1, 3, "spring", "autumn", "winter"),
  jeans: of(2, 3, "spring", "summer", "autumn", "winter"),
  chinos: of(3, 2, "spring", "summer", "autumn"),
  trousers: of(4, 3, "spring", "autumn", "winter"),
  shorts: of(2, 1, "summer"),
  overshirt: of(3, 3, "spring", "autumn"),
  jacket: of(2, 3, "spring", "autumn"),
  coat: of(4, 5, "autumn", "winter"),
  sneakers: of(2, 2, "spring", "summer", "autumn"),
  loafers: of(4, 2, "spring", "summer", "autumn"),
  boots: of(3, 4, "autumn", "winter"),
  scarf: of(3, 4, "autumn", "winter"),
  cap: of(1, 1, "spring", "summer"),
  belt: of(3, 1, "spring", "summer", "autumn", "winter"),
  bag: of(2, 1, "spring", "summer", "autumn", "winter"),
};

export const SUBTYPE_NAMES: Record<Subtype, string> = {
  "t-shirt": "T-shirt", "long-sleeve": "Long sleeve", shirt: "Shirt", knit: "Knit", hoodie: "Hoodie",
  jeans: "Jeans", chinos: "Chinos", trousers: "Trousers", shorts: "Shorts",
  overshirt: "Overshirt", jacket: "Jacket", coat: "Coat",
  sneakers: "Sneakers", loafers: "Loafers", boots: "Boots",
  scarf: "Scarf", cap: "Cap", belt: "Belt", bag: "Bag",
};
