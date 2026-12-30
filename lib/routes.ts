import { ITEM_TYPES, SEASONS, type ItemType, type Season } from "./data/types";
import type { Ground } from "./skies";

export const SEASON_NAMES: Record<Season, string> = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" };
export const TYPE_NAMES: Record<ItemType, string> = { top: "Tops", bottom: "Bottoms", outerwear: "Outerwear", shoes: "Shoes", accessory: "Accessories" };

export const PIECE_NAMES: Record<ItemType, string> = { top: "Top", bottom: "Bottoms", outerwear: "Outer", shoes: "Shoes", accessory: "Accessory" };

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
  /** `open` is the piece to show with its outfits. */
  closet: (season: Season, type: ItemType, open?: string) => `/${season}/${TYPE_SLUGS[type]}${open ? `?piece=${encodeURIComponent(open)}` : ""}`,
  /** `show` is the type to choose now, or "outfit" for the whole outfit. Without it the next missing type comes up. `editing` is the saved outfit to change. */
  combine: (season: Season, itemIds: string[], show?: ItemType | "outfit", editing?: string) =>
    `/${season}/combine?items=${itemIds.map(encodeURIComponent).join(",")}${show ? `&show=${show === "outfit" ? show : TYPE_SLUGS[show]}` : ""}${editing ? `&edit=${encodeURIComponent(editing)}` : ""}`,
  /** `outfit` is the saved outfit to return to afterwards. */
  item: (id: string, season?: Season, outfit?: string) => `/items/${encodeURIComponent(id)}${season ? `?season=${season}` : ""}${season && outfit ? `&outfit=${encodeURIComponent(outfit)}` : ""}`,
  outfits: "/outfits",
  outfit: (id: string) => `/outfits/${encodeURIComponent(id)}`,
  manage: "/closet",
  add: (season?: Season, type?: ItemType) => (season && type ? `/add?season=${season}&type=${TYPE_SLUGS[type]}` : "/add"),
};

/** Pages with the same name stay in place when the address changes: turning the outfit ring is no new page. */
export const pageOf = (pathname: string) => (pathname.startsWith("/outfits/") ? "/outfits" : pathname);

/** The part around the content that stays when moving between two closet pages. */
export const frameOf = (pathname: string) => {
  const [season, type, ...rest] = pathname.split("/").filter(Boolean);
  return season && type && rest.length === 0 && parseSeason(season) && parseType(type) ? "closet" : pathname;
};

/** Whose color fills the page: a season with everything in it, the outfits or the closet itself. */
export const groundOf = (pathname: string): Ground | undefined => {
  const page = pageOf(pathname);
  if (page === routes.outfits) return "outfits";
  if (page === routes.manage) return "closet";
  const [first = "", second, ...rest] = page.split("/").filter(Boolean);
  const season = parseSeason(first);
  if (!season || rest.length > 0) return undefined;
  if (!second) return season;
  const type = parseType(second);
  return type && season;
};

/** Combining has the color of the season until the outfit is whole, which only the page knows. See useOwnGround. */
export const hasOwnGround = (pathname: string) => pathname.endsWith("/combine");

/** How far a page is from the start. Decides the direction of the transition. Adding, editing and combining lie behind the clothes. */
export function depthOf(pathname: string) {
  if (/^\/(add|items)(\/|$)|\/combine$/.test(pathname)) return 3;
  return pathname.split("/").filter(Boolean).length;
}
