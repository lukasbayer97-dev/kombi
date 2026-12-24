"use client";

import { NavLink } from "@/components/navigation/nav-link";
import { ITEM_TYPES, SEASONS, type ItemType, type Season } from "@/lib/data/types";
import { useItems } from "@/lib/data/use-closet";
import { routes, SEASON_NAMES, TYPE_NAMES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ClosetError, TextLink } from "./screens";

export function ClosetView({ season, type }: { season: Season; type: ItemType }) {
  const items = useItems();
  const matching = items.status === "ready" ? items.data.filter((item) => item.type === type && item.seasons.includes(season)) : [];

  return (
    <div className="flex flex-1 flex-col px-gutter pb-section pt-2">
      <h1 tabIndex={-1} className="text-title font-medium">{SEASON_NAMES[season]} {TYPE_NAMES[type].toLowerCase()}</h1>
      <Switcher label="Season" options={SEASONS.map((s) => ({ href: routes.closet(s, type), name: SEASON_NAMES[s], current: s === season }))} className="mt-3" />
      <Switcher label="Type" options={ITEM_TYPES.map((t) => ({ href: routes.closet(season, t), name: TYPE_NAMES[t], current: t === type }))} />

      <div className="flex flex-1 flex-col justify-center pt-section">
        {items.status === "loading" && <p role="status" className="text-body text-muted-foreground">Opening your closet…</p>}
        {items.status === "error" && <ClosetError />}
        {items.status === "ready" && matching.length === 0 && (
          <div>
            <p className="text-body text-muted-foreground">Nothing here for {SEASON_NAMES[season].toLowerCase()} yet.</p>
            <TextLink href={routes.add(season, type)} className="mt-2">Add clothes</TextLink>
          </div>
        )}
        {/* The rail takes this place in step 3. */}
        {matching.length > 0 && <ul className="space-y-2 text-body">{matching.map((item) => <li key={item.id}>{item.name}</li>)}</ul>}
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
