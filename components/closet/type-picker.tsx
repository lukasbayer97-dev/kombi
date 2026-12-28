"use client";

import { NavLink } from "@/components/navigation/nav-link";
import { ITEM_TYPES, type Season } from "@/lib/data/types";
import { useItems } from "@/lib/data/use-closet";
import { routes, SEASON_NAMES, TYPE_NAMES } from "@/lib/routes";
import { ChoiceScreen, ClosetError, TextLink } from "./screens";

export function TypePicker({ season }: { season: Season }) {
  const items = useItems();

  return (
    <ChoiceScreen question={SEASON_NAMES[season]} back={{ href: routes.home, label: "Seasons" }}>
      {items.status === "error" && <li><ClosetError /></li>}
      {ITEM_TYPES.map((type, i) => {
        const count = items.status === "ready" ? items.data.filter((item) => item.type === type && item.seasons.includes(season)).length : null;
        if (count === 0) {
          return (
            <li key={type} data-dim-item className="kombi-rise flex flex-wrap items-baseline gap-x-4 md:py-1" style={{ "--i": i } as React.CSSProperties}>
              <span className="text-display">{TYPE_NAMES[type]}</span>
              <TextLink href={routes.add(season, type)} aria-label={`Add clothes to ${TYPE_NAMES[type]}`}>Add clothes</TextLink>
            </li>
          );
        }
        return (
          <li key={type} className="kombi-rise" style={{ "--i": i } as React.CSSProperties}>
            <NavLink
              data-dim-item
              href={routes.closet(season, type)}
              aria-label={count === null ? undefined : `${TYPE_NAMES[type]}, ${count} ${count === 1 ? "piece" : "pieces"}`}
              className="flex items-baseline gap-4 py-0.5 text-display font-medium md:py-1"
            >
              {TYPE_NAMES[type]}
              <span className="text-body font-normal tracking-normal text-muted-foreground tabular-nums">{count}</span>
            </NavLink>
          </li>
        );
      })}
    </ChoiceScreen>
  );
}
