"use client";

import { Suspense, useMemo } from "react";
import { NavLink } from "@/components/navigation/nav-link";
import { ITEM_TYPES, SEASONS, type ItemType, type Season } from "@/lib/data/types";
import { useItems } from "@/lib/data/use-closet";
import { routes, SEASON_NAMES, TYPE_NAMES } from "@/lib/routes";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Pieces } from "./pieces";
import { ClosetError } from "./screens";

export function ClosetView({ season, type }: { season: Season; type: ItemType }) {
  const items = useItems();
  const data = items.status === "ready" ? items.data : null;
  const matching = useMemo(() => data?.filter((item) => item.type === type && item.seasons.includes(season)) ?? [], [data, season, type]);
  const name = `${SEASON_NAMES[season]} ${TYPE_NAMES[type].toLowerCase()}`;

  return (
    <div data-white className="flex flex-1 flex-col pb-6 pt-2">
      <div className="px-gutter">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h1 tabIndex={-1} className="text-title font-medium">{name}</h1>
          <ButtonLink href={routes.add(season, type)} variant={items.status === "ready" && matching.length === 0 ? "primary" : "secondary"} icon="plus" compact>Add clothes</ButtonLink>
        </div>
        <Switcher label="Season" options={SEASONS.map((s) => ({ href: routes.closet(s, type), name: SEASON_NAMES[s], current: s === season }))} className="mt-3" />
        <Switcher label="Type" options={ITEM_TYPES.map((t) => ({ href: routes.closet(season, t), name: TYPE_NAMES[t], current: t === type }))} />
      </div>

      <div key={name} data-swap className="flex flex-1 flex-col justify-center py-4">
        {items.status === "loading" && <p role="status" className="px-gutter text-body text-muted-foreground">Opening your closet…</p>}
        {items.status === "error" && <div className="px-gutter"><ClosetError /></div>}
        {items.status === "ready" && matching.length === 0 && (
          <div className="px-gutter">
            <p className="text-body text-muted-foreground">Nothing here for {SEASON_NAMES[season].toLowerCase()} yet.</p>
          </div>
        )}
        {matching.length > 0 && (
          <Suspense>
            <Pieces
              all={matching}
              type={type}
              label={name}
              hint="Choose one to combine"
              actions={({ id }) => (
                <>
                  <ButtonLink href={routes.combine(season, [id])} icon="forward">Combine this</ButtonLink>
                  <ButtonLink href={routes.item(id, season)} variant="secondary" icon="edit">Edit</ButtonLink>
                </>
              )}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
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
