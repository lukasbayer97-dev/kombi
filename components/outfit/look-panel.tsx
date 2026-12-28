"use client";

import { useEffect, useRef } from "react";
import { textActionClass, TextLink } from "@/components/closet/screens";
import { NavLink } from "@/components/navigation/nav-link";
import type { Item, Outfit } from "@/lib/data/types";
import { SUBTYPE_NAMES } from "@/lib/photo/defaults";
import { routes, SEASON_NAMES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { PiecePicture } from "./piece-picture";

/** What the outfit in front is made of. */
export function LookPanel({ outfit, pieces, hot, reveal, onHot, onRemove }: {
  outfit: Outfit;
  pieces: readonly Item[];
  /** The piece that is pointed at, here or in the large view. */
  hot: string | null;
  /** Counts up when the hot piece should scroll into view. */
  reveal: number;
  onHot: (id: string | null) => void;
  onRemove: () => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  const shown = useRef(reveal);

  useEffect(() => {
    if (reveal === shown.current) return;
    shown.current = reveal;
    const row = list.current?.querySelector<HTMLElement>("[data-hot]");
    if (!row || !list.current) return;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    list.current.scrollTo({ left: row.offsetLeft - list.current.offsetLeft - 20, top: row.offsetTop - list.current.offsetTop - 12, behavior });
  }, [reveal]);

  const ids = pieces.map(({ id }) => id);
  return (
    <section aria-label="In this look" className="relative z-10 -mt-5 flex min-h-0 flex-col rounded-t-[1.25rem] bg-background md:mt-0 md:rounded-none md:border-l">
      <div className="flex items-baseline justify-between gap-3 px-5 pb-1 pt-4 md:px-8 md:pb-4 md:pt-6">
        <h2 className="text-body font-medium">{SEASON_NAMES[outfit.season]} outfit</h2>
        <span className="text-caption text-muted-foreground">{pieces.length} {pieces.length === 1 ? "piece" : "pieces"}</span>
      </div>
      <ul ref={list} key={outfit.id} className="flex snap-x snap-mandatory scroll-px-5 overflow-x-auto overscroll-x-contain px-5 [scrollbar-width:none] md:min-h-0 md:flex-1 md:snap-none md:flex-col md:overflow-x-visible md:overflow-y-auto md:px-8 md:[scrollbar-width:thin]">
        {pieces.map((piece, i) => (
          <li
            key={piece.id}
            data-hot={hot === piece.id || undefined}
            style={{ animationDelay: `${i * 85 + 80}ms` }}
            className={cn(
              "group kombi-row relative mr-4 grid shrink-0 snap-start grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-4 py-2 pr-4 last:mr-0",
              pieces.length > 1 ? "basis-[calc(100%-4rem)] border-r last:border-r-0" : "basis-full",
              "md:mr-0 md:basis-auto md:grid-cols-[3.25rem_minmax(0,1fr)_auto] md:border-r-0 md:border-t md:py-2 md:pr-0 md:last:border-b",
            )}
            onPointerEnter={(event) => { if (event.pointerType === "mouse") onHot(piece.id); }}
            onPointerLeave={(event) => { if (event.pointerType === "mouse") onHot(null); }}
          >
            <span className="relative">
              <PiecePicture item={piece} />
              <span aria-hidden="true" className="absolute -right-1 top-0 grid size-5 place-items-center rounded-full bg-background/90 text-caption tabular-nums transition-colors duration-(--motion-fast) group-data-hot:bg-foreground group-data-hot:text-background">{i + 1}</span>
            </span>
            <span className="min-w-0">
              <NavLink href={routes.item(piece.id, outfit.season)} className="inline-flex min-h-6 max-w-full items-center text-body underline decoration-transparent underline-offset-[6px] transition-colors duration-(--motion-fast) hover:decoration-foreground"><span className="line-clamp-2">{piece.name}</span></NavLink>
              <span className="block text-caption text-muted-foreground">{SUBTYPE_NAMES[piece.subtype]}</span>
            </span>
            <TextLink href={routes.combine(outfit.season, ids, piece.type, outfit.id)} aria-label={`Swap ${piece.name}`}>Swap</TextLink>
            <span aria-hidden="true" className="absolute inset-x-0 bottom-[-1px] hidden h-px origin-left scale-x-0 bg-foreground transition-transform duration-(--motion-slow) ease-kombi group-data-hot:scale-x-100 motion-reduce:transition-none md:block" />
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-6 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 md:flex-col md:items-stretch md:gap-1 md:px-8 md:pb-6 md:pt-5">
        <NavLink href={routes.combine(outfit.season, ids, "outfit", outfit.id)} className="grid min-h-12 flex-1 place-items-center rounded-lg bg-primary px-6 text-body font-medium text-primary-foreground transition-opacity duration-(--motion-fast) hover:opacity-85 md:flex-none">Edit outfit</NavLink>
        <button type="button" className={cn(textActionClass, "justify-center text-muted-foreground no-underline hover:text-foreground")} onClick={onRemove}>Remove</button>
      </div>
    </section>
  );
}
