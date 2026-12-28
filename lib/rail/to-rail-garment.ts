import type { ShelfKind } from "@/components/illustrations/shelf-art";
import type { GarmentKind, RailGarment } from "@/components/ui/product-rail-gallery";
import { samplePhoto } from "@/lib/data/placeholders";
import { SEASONS, type Item, type ItemType, type Subtype } from "@/lib/data/types";

export const ILLUSTRATIONS = {
  "t-shirt": "tee", "long-sleeve": "knit", shirt: "shirt", knit: "knit", hoodie: "hoodie",
  jeans: "trousers", chinos: "trousers", trousers: "trousers", shorts: "shorts",
  overshirt: "shirt", jacket: "jacket", coat: "coat",
  sneakers: "sneakers", loafers: "loafers", boots: "boots",
  scarf: "scarf", cap: "cap", belt: "belt", bag: "bag",
} as const satisfies Record<Subtype, GarmentKind | ShelfKind>;

/** Shoes and accessories stand on a shelf, everything else hangs. */
export function hangs(type: ItemType) {
  return type !== "shoes" && type !== "accessory";
}

/** The one place where closet items become what the rail and the shelf show. */
export function toRailGarment<Kind extends GarmentKind | ShelfKind>(item: Item, photoUrl: (photo: Blob) => string): RailGarment<Kind> {
  const seasons = SEASONS.filter((season) => item.seasons.includes(season));
  const list = seasons.length === SEASONS.length ? "all seasons" : seasons.join(", ");
  return {
    id: item.id,
    name: item.name,
    kind: ILLUSTRATIONS[item.subtype] as Kind,
    color: item.color,
    pattern: item.pattern,
    patternColor: item.secondaryColor,
    image: item.frontPhoto ? photoUrl(item.frontPhoto) : samplePhoto(item),
    backImage: item.backPhoto && photoUrl(item.backPhoto),
    sideImage: item.sidePhoto && photoUrl(item.sidePhoto),
    details: [list.charAt(0).toUpperCase() + list.slice(1)],
  };
}
