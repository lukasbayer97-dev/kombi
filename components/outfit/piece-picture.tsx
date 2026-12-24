"use client";

import { memo } from "react";
import { SHELF_VIEW, type ShelfKind } from "@/components/illustrations/shelf-art";
import { GarmentPicture, type GarmentKind } from "@/components/ui/product-rail-gallery";
import { ShelfFace } from "@/components/ui/shelf-gallery";
import type { Item } from "@/lib/data/types";
import { photoUrl } from "@/lib/rail/photo-url";
import { hangs, toRailGarment } from "@/lib/rail/to-rail-garment";

/** One piece on its portrait canvas, without rail or shelf. Decorative: name it next to it. */
export const PiecePicture = memo(function PiecePicture({ item }: { item: Item }) {
  return (
    <span aria-hidden="true" className="relative block aspect-[200/310] w-full drop-shadow-[2px_4px_4px_rgb(0_0_0/0.14)]">
      {hangs(item.type) ? (
        <GarmentPicture item={{ ...toRailGarment<GarmentKind>(item, photoUrl) }} />
      ) : (
        <span className="absolute inset-x-0 bottom-0" style={{ aspectRatio: `${SHELF_VIEW.width} / ${SHELF_VIEW.height}` }}>
          <ShelfFace item={toRailGarment<ShelfKind>(item, photoUrl)} face="front" />
        </span>
      )}
    </span>
  );
});
