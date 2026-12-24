"use client";

import { ClosetError, MessageScreen, textActionClass } from "@/components/closet/screens";
import { NavLink } from "@/components/navigation/nav-link";
import { closet } from "@/lib/data";
import { useItems, useOutfits } from "@/lib/data/use-closet";
import { WEAR_ORDER } from "@/lib/outfit-state";
import { routes, SEASON_NAMES } from "@/lib/routes";
import { PiecePicture } from "./piece-picture";

/** Temporary plain list: the outfit ring takes this place in step 6. */
export function OutfitList() {
  const items = useItems();
  const outfits = useOutfits();

  if (items.status === "error" || outfits.status === "error") return <div className="px-gutter pt-6"><ClosetError /></div>;
  if (items.status === "loading" || outfits.status === "loading") return <p role="status" className="px-gutter pt-6 text-body text-muted-foreground">Opening your outfits…</p>;
  if (outfits.data.length === 0) {
    return <MessageScreen title="No saved outfits yet" text="Pick a piece from your closet and save what you combine with it. It will hang here." action={{ href: routes.home, label: "Choose a season" }} />;
  }

  return (
    <div className="px-gutter pb-section pt-2">
      <h1 tabIndex={-1} className="text-title font-medium">Outfits</h1>
      <ul className="mt-6 flex flex-col gap-10">
        {outfits.data.map((outfit) => {
          const pieces = WEAR_ORDER.flatMap((type) => items.data.filter((item) => item.type === type && outfit.itemIds.includes(item.id)));
          const name = `${SEASON_NAMES[outfit.season]} outfit`;
          return (
            <li key={outfit.id}>
              <NavLink href={routes.combine(outfit.season, outfit.itemIds, "outfit")} aria-label={`${name}: ${pieces.map((piece) => piece.name).join(", ")}`} className="flex max-w-xl gap-3">
                {pieces.map((piece) => <span key={piece.id} className="w-1/5 max-w-24"><PiecePicture item={piece} /></span>)}
              </NavLink>
              <div className="mt-2 flex items-center gap-6">
                <span className="text-body">{name}</span>
                <button type="button" aria-label={`Remove ${name}`} className={`${textActionClass} text-muted-foreground`} onClick={() => void closet.removeOutfit(outfit.id)}>Remove</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
