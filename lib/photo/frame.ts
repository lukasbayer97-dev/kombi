import type { Subtype } from "@/lib/data/types";
import type { Box } from "./mask";

/** Every photo is stored on this canvas, so front, back and side line up. */
export const CANVAS = { width: 200, height: 310 } as const;
/** Pixels per canvas unit in the stored photo. */
export const DENSITY = 4;

type Spot = {
  /** Hanging pieces are placed by their top edge, standing ones by their bottom edge. */
  edge: "top" | "bottom";
  at: number;
  width: number;
  height: number;
};

// On the rail a photo is drawn at 92% and starts at 24.8. These put the collar
// just above the hanger (28 on the rail) and the waistband in the clips (50).
const fromRail = (y: number) => (y - 24.8) / 0.92;
const hung = (top: number, hem: number): Spot => ({ edge: "top", at: fromRail(top), width: 194, height: fromRail(hem) - fromRail(top) });
const standing = (width: number, height: number): Spot => ({ edge: "bottom", at: 305, width, height });

const COLLAR = 28;
const WAIST = 50;

const SPOTS: Record<Subtype, Spot> = {
  "t-shirt": hung(COLLAR, 240), "long-sleeve": hung(COLLAR, 236), shirt: hung(COLLAR, 244), knit: hung(COLLAR, 234), hoodie: hung(COLLAR, 238),
  jeans: hung(WAIST, 296), chinos: hung(WAIST, 296), trousers: hung(WAIST, 298), shorts: hung(WAIST, 178),
  overshirt: hung(COLLAR, 246), jacket: hung(COLLAR, 238), coat: hung(COLLAR, 296),
  sneakers: standing(172, 150), loafers: standing(172, 130), boots: standing(165, 160),
  scarf: standing(162, 180), cap: standing(162, 120), belt: standing(150, 130), bag: standing(150, 195),
};

/** Where a cut-out goes before any adjustment. */
export function place(subtype: Subtype, size: { width: number; height: number }): Box {
  const spot = SPOTS[subtype];
  const scale = Math.min(spot.width / size.width, spot.height / size.height);
  const width = size.width * scale;
  const height = size.height * scale;
  return { x: (CANVAS.width - width) / 2, y: spot.edge === "top" ? spot.at : spot.at - height, width, height };
}

/** Scales from the hanger or the shelf, so the piece stays attached, then moves. */
export function adjust(box: Box, subtype: Subtype, scale: number, offset: { x: number; y: number }): Box {
  const width = box.width * scale;
  const height = box.height * scale;
  const top = SPOTS[subtype].edge === "top" ? box.y : box.y + box.height - height;
  return { x: box.x + (box.width - width) / 2 + offset.x, y: top + offset.y, width, height };
}
