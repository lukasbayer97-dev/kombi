"use client";

import { memo } from "react";
import { SHELF_VIEW, ShelfArt, type ShelfKind } from "@/components/illustrations/shelf-art";
import { GarmentArt, Photo, type GarmentKind } from "@/components/ui/garment-art";
import type { Item } from "@/lib/data/types";
import { photoUrl } from "@/lib/pieces/photo-url";
import { ILLUSTRATIONS, MIDDLE, photoOf, stands, type View } from "@/lib/pieces/picture";

/** One piece on its portrait canvas. Decorative: name it next to it. */
export const PiecePicture = memo(function PiecePicture({ item, view = "front", centered = false }: {
  item: Item;
  view?: View;
  /** Moves the piece itself, not its canvas, to the middle. */
  centered?: boolean;
}) {
  const photo = photoOf(item, view, photoUrl);
  const drawn = { color: item.color, pattern: item.pattern, patternColor: item.secondaryColor, face: view === "back" ? "back" as const : "front" as const };
  return (
    <span
      aria-hidden="true"
      className="relative block aspect-[200/310] w-full drop-shadow-[2px_4px_4px_rgb(0_0_0/0.14)]"
      style={centered ? { transform: `translateY(${((155 - MIDDLE[item.subtype]) / 310) * 100}%)` } : undefined}
    >
      {photo ? <Photo src={photo} /> : stands(item.type) ? (
        <span className="absolute inset-x-0 bottom-0" style={{ aspectRatio: `${SHELF_VIEW.width} / ${SHELF_VIEW.height}` }}>
          <ShelfArt kind={ILLUSTRATIONS[item.subtype] as ShelfKind} {...drawn} />
        </span>
      ) : <GarmentArt kind={ILLUSTRATIONS[item.subtype] as GarmentKind} {...drawn} />}
    </span>
  );
});
