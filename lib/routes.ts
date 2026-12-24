import { ITEM_TYPES, SEASONS, type ItemType, type Season } from "./data/types";

export const SEASON_NAMES: Record<Season, string> = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" };
export const TYPE_NAMES: Record<ItemType, string> = { top: "Tops", bottom: "Bottoms", outerwear: "Outerwear", shoes: "Shoes", accessory: "Accessories" };

const TYPE_SLUGS: Record<ItemType, string> = { top: "tops", bottom: "bottoms", outerwear: "outerwear", shoes: "shoes", accessory: "accessories" };

export const TYPE_SLUG_LIST = ITEM_TYPES.map((type) => TYPE_SLUGS[type]);

export function parseSeason(slug: string): Season | undefined {
  return SEASONS.find((season) => season === slug);
}

export function parseType(slug: string): ItemType | undefined {
  return ITEM_TYPES.find((type) => TYPE_SLUGS[type] === slug);
}

export const routes = {
  home: "/",
  season: (season: Season) => `/${season}`,
  closet: (season: Season, type: ItemType) => `/${season}/${TYPE_SLUGS[type]}`,
  combine: (season: Season, itemIds: string[]) => `/${season}/combine?items=${itemIds.map(encodeURIComponent).join(",")}`,
  item: (id: string) => `/items/${encodeURIComponent(id)}`,
  outfits: "/outfits",
  manage: "/closet",
  add: (season?: Season, type?: ItemType) => (season && type ? `/add?season=${season}&type=${TYPE_SLUGS[type]}` : "/add"),
};

/** How far a page is from the start. Decides the direction of the transition. */
export function depthOf(pathname: string) {
  return pathname.split("/").filter(Boolean).length;
}
