import type { Item, ItemType } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import { PiecePicture } from "./piece-picture";

type Spot = { left: number; top: number; width: number; z: number; pin: [x: number, y: number] };

/** Clothes laid out the way they are worn, in percent of a 9:16 frame. */
const SPOTS: Record<ItemType, Spot> = {
  outerwear: { left: -4, top: -3, width: 66, z: 1, pin: [15, 24] },
  bottom: { left: 18, top: 27.5, width: 64, z: 2, pin: [50, 60] },
  top: { left: 17, top: -3, width: 66, z: 3, pin: [50, 21] },
  shoes: { left: 28, top: 61.5, width: 44, z: 4, pin: [50, 92] },
  accessory: { left: 70, top: 43, width: 34, z: 5, pin: [87, 65] },
};
/** With something to wear over it, the top moves aside so both are seen. */
const TOP_BESIDE: Pick<Spot, "left" | "pin"> = { left: 36, pin: [69, 21] };

export const FIGURE_RATIO = 9 / 16;

export function spotOf(type: ItemType, pieces: readonly Item[]): Spot {
  const beside = type === "top" && pieces.some((piece) => piece.type === "outerwear");
  return { ...SPOTS[type], ...(beside && TOP_BESIDE) };
}

export function OutfitFigure({ pieces, className, children }: { pieces: readonly Item[]; className?: string; children?: React.ReactNode }) {
  return (
    <span className={cn("relative block aspect-[9/16] h-(--figure-height)", className)}>
      <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-[6%] w-[90%] -translate-x-1/2 translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(20_16_12/0.26),rgb(20_16_12/0.1)_50%,transparent)]" />
      {pieces.map((piece) => {
        const { left, top, width, z } = spotOf(piece.type, pieces);
        return <span key={piece.id} className="absolute" style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, zIndex: z }}><PiecePicture item={piece} /></span>;
      })}
      {children}
    </span>
  );
}
