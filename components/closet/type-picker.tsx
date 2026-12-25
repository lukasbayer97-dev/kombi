"use client";

import { NavLink } from "@/components/navigation/nav-link";
import { SkySpot } from "@/components/sky/sky-spot";
import { ITEM_TYPES, type Season } from "@/lib/data/types";
import { useItems } from "@/lib/data/use-closet";
import { routes, SEASON_NAMES, TYPE_NAMES } from "@/lib/routes";
import { ChoiceScreen, ClosetError, TextLink } from "./screens";

export function TypePicker({ season }: { season: Season }) {
  const items = useItems();

  return (
    <ChoiceScreen question={SEASON_NAMES[season]} picture={<SkySpot season={season} hour={0.1} className="min-h-32 flex-1 md:flex-[0_0_42%]" />}>
      {items.status === "error" && <li><ClosetError /></li>}
      {ITEM_TYPES.map((type) => {
        const count = items.status === "ready" ? items.data.filter((item) => item.type === type && item.seasons.includes(season)).length : null;
        if (count === 0) {
          return (
            <li key={type} className="flex flex-wrap items-baseline gap-x-4">
              <span className="text-display text-muted-foreground">{TYPE_NAMES[type]}</span>
              <TextLink href={routes.add(season, type)} aria-label={`Add clothes to ${TYPE_NAMES[type]}`}>Add clothes</TextLink>
            </li>
          );
        }
        return (
          <li key={type}>
            <NavLink
              href={routes.closet(season, type)}
              aria-label={count === null ? undefined : `${TYPE_NAMES[type]}, ${count} ${count === 1 ? "piece" : "pieces"}`}
              className="group flex items-baseline gap-4 text-display font-medium"
            >
              {TYPE_NAMES[type]}
              <span className="text-body font-normal tracking-normal text-muted-foreground tabular-nums transition-colors duration-(--motion-fast) group-hover:text-foreground">{count}</span>
            </NavLink>
          </li>
        );
      })}
    </ChoiceScreen>
  );
}
