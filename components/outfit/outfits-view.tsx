"use client";

import { useMemo } from "react";
import { ClosetError, MessageScreen } from "@/components/closet/screens";
import { useItems, useOutfits } from "@/lib/data/use-closet";
import { WEAR_ORDER } from "@/lib/outfit-state";
import { routes } from "@/lib/routes";
import { Runway } from "./runway";

/** Saved outfits, newest first. With an id, that one stands in front. */
export function OutfitsView({ id }: { id?: string }) {
  const items = useItems();
  const outfits = useOutfits();
  const looks = useMemo(() => {
    if (items.status !== "ready" || outfits.status !== "ready") return [];
    return outfits.data
      .map((outfit) => ({ outfit, pieces: WEAR_ORDER.flatMap((type) => items.data.filter((item) => item.type === type && outfit.itemIds.includes(item.id))) }))
      .filter(({ pieces }) => pieces.length > 0);
  }, [items, outfits]);

  if (items.status === "error" || outfits.status === "error") return <div className="px-gutter pt-6"><ClosetError /></div>;
  if (items.status === "loading" || outfits.status === "loading") return <p role="status" className="px-gutter pt-6 text-body text-muted-foreground">Opening your outfits…</p>;
  if (looks.length === 0) {
    return <MessageScreen title="No saved outfits yet" text="Pick a piece from your closet and save what you combine with it. It will stand here." action={{ href: routes.home, label: "Choose a season" }} />;
  }
  return <Runway looks={looks} startId={id} />;
}
