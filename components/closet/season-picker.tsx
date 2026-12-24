"use client";

import { useSyncExternalStore } from "react";
import { NavLink } from "@/components/navigation/nav-link";
import { SEASONS } from "@/lib/data/types";
import { routes, SEASON_NAMES } from "@/lib/routes";
import { seasonOf } from "@/lib/seasons";
import { cn } from "@/lib/utils";
import { ChoiceScreen } from "./screens";

const subscribe = () => () => {};

export function SeasonPicker() {
  // The page is prebuilt, so today's season is only known in the browser.
  const current = useSyncExternalStore(subscribe, () => seasonOf(new Date()), () => null);

  return (
    <ChoiceScreen question="Which season are you dressing for?">
      {SEASONS.map((season) => (
        <li key={season}>
          <NavLink
            href={routes.season(season)}
            className={cn("flex items-baseline gap-4 text-display transition-colors duration-(--motion-base) hover:text-foreground", season === current ? "font-medium text-foreground" : "text-muted-foreground")}
          >
            {SEASON_NAMES[season]}
            {season === current && <span className="text-caption font-normal tracking-normal text-muted-foreground">Now</span>}
          </NavLink>
        </li>
      ))}
    </ChoiceScreen>
  );
}
