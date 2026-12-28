import type { ShelfKind } from "@/components/illustrations/shelf-art";
import type { GarmentKind } from "@/components/ui/garment-art";
import { samplePhoto } from "@/lib/data/placeholders";
import type { Item, ItemType, Subtype } from "@/lib/data/types";

export const ILLUSTRATIONS = {
  "t-shirt": "tee", "long-sleeve": "knit", shirt: "shirt", knit: "knit", hoodie: "hoodie",
  jeans: "trousers", chinos: "trousers", trousers: "trousers", shorts: "shorts",
  overshirt: "shirt", jacket: "jacket", coat: "coat",
  sneakers: "sneakers", loafers: "loafers", boots: "boots",
  scarf: "scarf", cap: "cap", belt: "belt", bag: "bag",
} as const satisfies Record<Subtype, GarmentKind | ShelfKind>;

/** Shoes and accessories stand on the lower edge of their canvas, everything else starts at the top. */
export const stands = (type: ItemType) => type === "shoes" || type === "accessory";

export type View = "front" | "back" | "side";
export const VIEW_NAMES: Record<View, string> = { front: "Front", back: "Back", side: "Side" };

/** The photo of one side. Without any photo the piece is drawn. */
export function photoOf(item: Item, view: View, photoUrl: (photo: Blob) => string): string | undefined {
  const photo = { front: item.frontPhoto, back: item.backPhoto, side: item.sidePhoto }[view];
  return photo ? photoUrl(photo) : view === "front" ? samplePhoto(item) : undefined;
}

/** The sides there is something to see of. */
export function viewsOf(item: Item): View[] {
  if (!item.frontPhoto) return samplePhoto(item) ? ["front"] : ["front", "back"];
  return ["front", ...(item.backPhoto ? ["back" as const] : []), ...(item.sidePhoto ? ["side" as const] : [])];
}

/** Where the middle of a piece usually is on its canvas, which is 310 high. Puts all kinds in the middle of their square. */
export const MIDDLE: Record<Subtype, number> = {
  "t-shirt": 116, "long-sleeve": 116, shirt: 112, knit: 116, hoodie: 108,
  jeans: 150, chinos: 158, trousers: 158, shorts: 96,
  overshirt: 118, jacket: 114, coat: 140,
  sneakers: 262, loafers: 245, boots: 252,
  scarf: 245, cap: 260, belt: 262, bag: 208,
};
