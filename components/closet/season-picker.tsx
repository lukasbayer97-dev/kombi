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
      <h1 tabIndex={-1} className="text-balance text-title font-medium">Which season are you dressing for?</h1>
      <ul className="mt-4 flex flex-1 flex-col gap-4 md:mt-6 md:flex-row md:gap-0">
        {SEASONS.map((season) => (
          <li key={season} className="flex min-h-32 min-w-0 flex-1 transition-[flex-grow] duration-(--motion-slow) ease-kombi focus-within:grow-[1.35] motion-reduce:transition-none md:min-h-96 md:hover:grow-[1.35]">
            <NavLink href={routes.season(season)} className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-baseline justify-between gap-x-4 border-t border-foreground pb-2 pt-1 md:block md:pb-4 md:pr-4 md:pt-3">
                <span className="block text-sheet font-medium">{SEASON_NAMES[season]}</span>
                <span className="block text-body text-muted-foreground">{season === current ? `Now · ${SKIES[season].line}` : SKIES[season].line}</span>
              </span>
              <SkySpot season={season} hour={0.25} fold className="flex-1" />
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
