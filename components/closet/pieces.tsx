"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { ShelfKind } from "@/components/illustrations/shelf-art";
import { ClothingRailHero, type GarmentKind } from "@/components/ui/product-rail-gallery";
import { ShelfGallery } from "@/components/ui/shelf-gallery";
import type { Item, ItemType, Season } from "@/lib/data/types";
import { pageOf } from "@/lib/rail/paging";
import { photoUrl } from "@/lib/rail/photo-url";
import { hangs, toRailGarment } from "@/lib/rail/to-rail-garment";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { textActionClass, TextLink } from "./screens";

/** Hangs the pieces on the rail or puts them on the shelf, twelve at a time. */
export function Pieces({ all, season, type, label }: { all: Item[]; season: Season; type: ItemType; label: string }) {
  const pathname = usePathname();
  const wanted = Number(useSearchParams().get("page") ?? 1);
  const { items, page, pages, from, to } = useMemo(() => pageOf(all, wanted), [all, wanted]);
  // The same list between renders, or the rail would start over.
  const hanging = useMemo(() => (hangs(type) ? items.map((item) => toRailGarment<GarmentKind>(item, photoUrl)) : []), [items, type]);
  const standing = useMemo(() => (hangs(type) ? [] : items.map((item) => toRailGarment<ShelfKind>(item, photoUrl))), [items, type]);

  const caption = pages > 1 ? `${from}–${to} of ${all.length}` : `${all.length} ${all.length === 1 ? "piece" : "pieces"}`;
  const actions = ({ id }: { id: string }) => (
    <>
      <TextLink href={routes.combine(season, [id])}>Combine this</TextLink>
      <TextLink href={routes.item(id)} className="text-muted-foreground no-underline hover:text-foreground">Edit</TextLink>
    </>
  );

  return (
    <div>
      {/* A new key per page: the rail keeps positions and selection by place. */}
      {hangs(type)
        ? <ClothingRailHero key={page} items={hanging} aria-label={label} hanger="wood" caption={caption} renderDetailAction={actions} />
        : <ShelfGallery key={page} items={standing} label={label} caption={caption} renderDetailAction={actions} />}
      {pages > 1 && (
        <nav aria-label="Pages" className="flex justify-center gap-8">
          <PageLink href={`${pathname}?page=${page - 1}`} disabled={page === 1}>Previous</PageLink>
          <PageLink href={`${pathname}?page=${page + 1}`} disabled={page === pages}>Next</PageLink>
        </nav>
      )}
    </div>
  );
}

function PageLink({ disabled, href, children }: { disabled: boolean; href: string; children: React.ReactNode }) {
  if (disabled) return <span aria-hidden="true" className={cn(textActionClass, "invisible")}>{children}</span>;
  return <TextLink href={href}>{children}</TextLink>;
}
