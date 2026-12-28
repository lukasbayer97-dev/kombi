"use client";

import { NavLink } from "@/components/navigation/nav-link";
import { SkySpot } from "@/components/sky/sky-spot";
import { SEASONS } from "@/lib/data/types";
import { routes, SEASON_NAMES } from "@/lib/routes";
import { SKIES } from "@/lib/skies";
import { useCurrentSeason } from "@/lib/use-current-season";

/** A year of skies: four sheets that hang side by side, or lie one below the other on a phone. */
export function SeasonPicker() {
  const current = useCurrentSeason();

  return (
    <div className="flex flex-1 flex-col px-gutter pb-6 pt-2 md:pt-6">
      <h1 tabIndex={-1} className="text-balance text-title font-medium text-muted-foreground lg:text-soft-foreground">Which season are you dressing for?</h1>
      <ul data-dim className="mt-5 flex flex-1 flex-col gap-5 md:mt-8 md:flex-row md:gap-0">
        {SEASONS.map((season) => (
          <li key={season} className="flex min-h-32 min-w-0 flex-1 md:min-h-96">
            <NavLink href={routes.season(season)} data-dim-item className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-baseline justify-between gap-x-4 pb-2 md:block md:pb-4 md:pr-4">
                <span className="block text-sheet font-medium">{SEASON_NAMES[season]}</span>
                <span className="block text-body">{season === current && "Now"}<span aria-hidden="true" className="text-soft-foreground">{season === current && " · "}{SKIES[season].line}</span></span>
              </span>
              <SkySpot season={season} hour={0.25} fold className="flex-1" />
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
