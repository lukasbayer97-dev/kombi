"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ClosetError, MessageScreen } from "@/components/closet/screens";
import type { Item, Season } from "@/lib/data";
import { useItems } from "@/lib/data/use-closet";
import { parseSeason, parseType, routes } from "@/lib/routes";
import { ItemEditor } from "./item-editor";

export function AddItem() {
  const params = useSearchParams();
  useItems(); // fills a new closet with the samples first, so they stay in front of the user's pieces
  return <ItemEditor startType={parseType(params.get("type") ?? "")} startSeason={parseSeason(params.get("season") ?? "")} />;
}

export function EditItem({ id }: { id: string }) {
  const items = useItems();
  const params = useSearchParams();
  const season = parseSeason(params.get("season") ?? "");
  if (items.status === "loading") return <p role="status" className="px-gutter pt-6 text-body text-muted-foreground">Opening your closet…</p>;
  if (items.status === "error") return <div className="px-gutter pt-6"><ClosetError /></div>;
  return <EditFound key={id} found={items.data.find((piece) => piece.id === id)} season={season} outfit={params.get("outfit") ?? undefined} />;
}

function EditFound({ found, season, outfit }: { found?: Item; season?: Season; outfit?: string }) {
  // Keeps the editor in place while the piece is saved or deleted.
  const [item] = useState(found);
  if (!item) return <MessageScreen title="Not in your closet" text="This piece is no longer here." action={{ href: routes.home, label: "Choose a season" }} />;
  return <ItemEditor item={item} startSeason={season} fromOutfit={outfit} />;
}
