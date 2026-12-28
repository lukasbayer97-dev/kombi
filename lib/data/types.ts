export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];

export const ITEM_TYPES = ["top", "bottom", "outerwear", "shoes", "accessory"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const PATTERNS = ["solid", "striped", "checked", "printed"] as const;
export type Pattern = (typeof PATTERNS)[number];

export type Level = 1 | 2 | 3 | 4 | 5;

export const SUBTYPES = {
  top: ["t-shirt", "long-sleeve", "shirt", "knit", "hoodie"],
  bottom: ["jeans", "chinos", "trousers", "shorts"],
  outerwear: ["overshirt", "jacket", "coat"],
  shoes: ["sneakers", "loafers", "boots"],
  accessory: ["scarf", "cap", "belt", "bag"],
} as const satisfies Record<ItemType, readonly string[]>;

export type Subtype = (typeof SUBTYPES)[ItemType][number];

export interface Item {
  id: string;
  name: string;
  /** Milliseconds since 1970. */
  createdAt: number;
  frontPhoto?: Blob;
  backPhoto?: Blob;
  sidePhoto?: Blob;
  type: ItemType;
  subtype: Subtype;
  /** Main color as #rrggbb. */
  color: string;
  secondaryColor?: string;
  pattern: Pattern;
  brand?: string;
  /** As on the label, for example "M", "EU 42" or "90 cm". See lib/sizes.ts. */
  size?: string;
  /** 1 is sportswear, 5 is black tie. */
  formality: Level;
  /** 1 is barely there, 5 is deep winter. */
  warmth: Level;
  /** One or more. */
  seasons: Season[];
  /** Set only on the sample pieces, so they can be cleared in one action. */
  placeholder?: true;
}

export type NewItem = Omit<Item, "id" | "createdAt" | "placeholder">;

export interface Outfit {
  id: string;
  itemIds: string[];
  season: Season;
  /** Milliseconds since 1970. */
  createdAt: number;
}
