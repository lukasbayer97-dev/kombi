"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { ShelfKind } from "@/components/illustrations/shelf-art";
import { ClothingRailHero, type GarmentKind } from "@/components/ui/product-rail-gallery";
import { SkySpot } from "@/components/sky/sky-spot";
import { ShelfGallery } from "@/components/ui/shelf-gallery";
import type { Item, ItemType, Season } from "@/lib/data/types";
import { pageOf } from "@/lib/rail/paging";
import { photoUrl } from "@/lib/rail/photo-url";
import { hangs, toRailGarment } from "@/lib/rail/to-rail-garment";
import { cn } from "@/lib/utils";
import { textActionClass, TextLink } from "./screens";

/** What to say about a piece, next to its name. */
export type Notes = ReadonlyMap<string, { description?: string; details?: string[] }>;

/** Hangs the pieces on the rail or puts them on the shelf, twelve at a time. */
export function Pieces({ all, season, hour, type, label, caption, notes, maxHeight, actions }: {
  /** Pieces of one type. Keep the same list between renders, or the rail starts over. */
  all: Item[];
  season: Season;
  /** Time of day in the sky behind the pieces. */
  hour: number;
  type: ItemType;
  label: string;
  /** Shown while no piece is selected. Defaults to the number of pieces. */
  caption?: string;
  notes?: Notes;
  /** Largest height of a hanging piece in pixels. */
  maxHeight?: number;
  actions: (piece: { id: string }) => React.ReactNode;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const wanted = Number(params.get("page") ?? 1);
  const { items, page, pages, from, to } = useMemo(() => pageOf(all, wanted), [all, wanted]);
  const hanging = useMemo(() => (hangs(type) ? items.map((item) => ({ ...toRailGarment<GarmentKind>(item, photoUrl), ...notes?.get(item.id) })) : []), [items, type, notes]);
  const standing = useMemo(() => (hangs(type) ? [] : items.map((item) => ({ ...toRailGarment<ShelfKind>(item, photoUrl), ...notes?.get(item.id) }))), [items, type, notes]);

  const count = pages > 1 ? `${from}–${to} of ${all.length}` : `${all.length} ${all.length === 1 ? "piece" : "pieces"}`;
  const pageHref = (to: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(to));
    return `${pathname}?${next}`;
  };

  return (
    <div className="relative">
      <SkySpot season={season} hour={hour} strength={0.6} soft={150} className="absolute -inset-x-40 -top-4 bottom-16 -z-10" />
      {/* A new key per page: the rail keeps positions and selection by place. */}
      {hangs(type)
        ? <ClothingRailHero key={page} items={hanging} aria-label={label} hanger="wood" maxHeight={maxHeight} caption={caption ?? count} renderDetailAction={actions} />
        : <ShelfGallery key={page} items={standing} label={label} caption={caption ?? count} renderDetailAction={actions} />}
      {pages > 1 && (
        <nav aria-label="Pages" className="flex justify-center gap-8">
          <PageLink href={pageHref(page - 1)} disabled={page === 1}>Previous</PageLink>
          <PageLink href={pageHref(page + 1)} disabled={page === pages}>Next</PageLink>
        </nav>
      )}
    </div>
  );
}

function PageLink({ disabled, href, children }: { disabled: boolean; href: string; children: React.ReactNode }) {
  if (disabled) return <span aria-hidden="true" className={cn(textActionClass, "invisible")}>{children}</span>;
  return <TextLink href={href}>{children}</TextLink>;
}
