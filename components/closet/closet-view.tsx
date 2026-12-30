"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { BackLink } from "@/components/navigation/back-link";
import { NavLink } from "@/components/navigation/nav-link";
import { ITEM_TYPES, SEASONS, type Item, type ItemType, type Season } from "@/lib/data/types";
import { useItems } from "@/lib/data/use-closet";
import { routes, SEASON_NAMES, TYPE_NAMES } from "@/lib/routes";
import { ButtonLink } from "@/components/ui/button";
import { labelOf } from "@/lib/sizes";
import { cn } from "@/lib/utils";
import { SUBTYPE_NAMES } from "@/lib/photo/defaults";
import { ClothesGrid, type Note } from "./clothes-grid";
import { OutfitIdeas } from "./outfit-ideas";
import { ClosetError } from "./screens";

export function ClosetView({ season, type }: { season: Season; type: ItemType }) {
  const items = useItems();
  const data = items.status === "ready" ? items.data : null;
  const matching = useMemo(() => data?.filter((item) => item.type === type && item.seasons.includes(season)) ?? [], [data, season, type]);
  const notes = useMemo(() => new Map<string, Note>(matching.map((item) => [item.id, { corner: SUBTYPE_NAMES[item.subtype], details: [labelOf(item), seasonsOf(item)].filter((line) => line !== undefined) }])), [matching]);
  const name = `${SEASON_NAMES[season]} ${TYPE_NAMES[type].toLowerCase()}`;

  return (
    <div className="flex flex-1 flex-col md:h-[calc(100svh-4.25rem)] md:flex-none">
      <div className="px-gutter">
        <BackLink href={routes.season(season)} label={SEASON_NAMES[season]} />
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h1 tabIndex={-1} className="flex items-baseline gap-3 text-title font-medium">{name}{matching.length > 0 && <span className="text-body font-normal tracking-normal text-muted-foreground tabular-nums"><span className="sr-only">, </span>{matching.length}<span className="sr-only"> pieces</span></span>}</h1>
          <ButtonLink href={routes.add(season, type)} variant={items.status === "ready" && matching.length === 0 ? "primary" : "secondary"} icon="plus" compact>Add clothes</ButtonLink>
        </div>
        <div className="mb-1 mt-1 flex flex-wrap justify-between gap-x-10 md:mb-2">
          <Switcher label="Type" options={ITEM_TYPES.map((t) => ({ href: routes.closet(season, t), name: TYPE_NAMES[t], current: t === type }))} />
          <Switcher label="Season" options={SEASONS.map((s) => ({ href: routes.closet(s, type), name: SEASON_NAMES[s], current: s === season }))} />
        </div>
      </div>

      <div key={name} data-swap className={cn("flex min-h-[24rem] flex-1 flex-col md:min-h-0", matching.length === 0 && "justify-center pb-section")}>
        {items.status === "loading" && <p role="status" className="px-gutter text-body text-muted-foreground">Opening your closet…</p>}
        {items.status === "error" && <div className="px-gutter"><ClosetError /></div>}
        {items.status === "ready" && matching.length === 0 && (
          <div className="px-gutter">
            <p className="text-body text-muted-foreground">Nothing here for {SEASON_NAMES[season].toLowerCase()} yet.</p>
          </div>
        )}
        {matching.length > 0 && (
          <Pieces
            items={matching}
            season={season}
            all={data ?? []}
            label={name}
            notes={notes}
          />
        )}
      </div>
    </div>
  );
}

/** The grid. The open piece is part of the address, so the way back from an outfit leads to it. */
function Pieces({ season, all, ...grid }: { items: Item[]; season: Season; all: Item[]; label: string; notes: ReadonlyMap<string, Note> }) {
  const open = useSearchParams().get("piece") ?? undefined;
  return (
    <ClothesGrid
      {...grid}
      season={season}
      className="flex-1"
      startOpen={open}
      onOpen={(id) => window.history.replaceState(null, "", id ? `?piece=${encodeURIComponent(id)}` : window.location.pathname)}
      actions={({ id }) => (
        <>
          <ButtonLink href={routes.combine(season, [id])} variant="secondary" icon="swap">Combine yourself</ButtonLink>
          <ButtonLink href={routes.item(id, season)} variant="quiet" icon="edit">Edit</ButtonLink>
        </>
      )}
      beside={(item) => <OutfitIdeas item={item} season={season} all={all} />}
    />
  );
}

function seasonsOf(item: Item) {
  const seasons = SEASONS.filter((season) => item.seasons.includes(season));
  const list = seasons.length === SEASONS.length ? "all seasons" : seasons.join(", ");
  return list.charAt(0).toUpperCase() + list.slice(1);
}

function Switcher({ label, options, className }: { label: string; options: { href: string; name: string; current: boolean }[]; className?: string }) {
  return (
    <nav aria-label={label} className={className}>
      <ul className="flex flex-wrap gap-x-4 text-caption sm:gap-x-6">
        {options.map(({ href, name, current }) => (
          <li key={href}>
            <NavLink href={href} aria-current={current ? "page" : undefined} className={cn("inline-flex min-h-touch items-center transition-colors duration-(--motion-fast) hover:text-foreground", current ? "font-medium text-foreground" : "text-muted-foreground")}>
              {name}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
