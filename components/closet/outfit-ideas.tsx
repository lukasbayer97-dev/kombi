"use client";

import { useMemo, useState } from "react";
import { NavLink } from "@/components/navigation/nav-link";
import { OutfitFigure } from "@/components/outfit/outfit-figure";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { closet, type Item, type Season } from "@/lib/data";
import { useOutfits } from "@/lib/data/use-closet";
import { outfitsWith, type OutfitIdea } from "@/lib/engine";
import { paletteName } from "@/lib/engine/palette";
import { sameOutfit, WEAR_ORDER } from "@/lib/outfit-state";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** Whole outfits around one piece, ready to look at or to save. */
export function OutfitIdeas({ item, season, all }: { item: Item; season: Season; all: readonly Item[] }) {
  const { list, matches } = useMemo(() => outfitsWith(all, item, season), [all, item, season]);

  return (
    <section aria-label="Suggested outfits" className="flex flex-col md:min-h-svh md:border-l md:border-foreground/16">
      <div className="px-gutter pb-4 md:px-6 md:pt-5">
        <h3 className="flex min-h-touch items-center text-body font-medium">{matches ? "Outfits with this piece" : "No good match yet"}</h3>
        {!matches && <p className="max-w-[40ch] text-body text-muted-foreground">{list.length > 0 ? "These come closest. More clothes bring better outfits." : `Add clothes for ${season}, and outfits show up here.`}</p>}
        {list.length === 0 && <ButtonLink href={routes.add()} icon="plus" variant="secondary" className="mt-4">Add clothes</ButtonLink>}
      </div>
      {list.length > 0 && (
        <ul className={cn("grid grid-cols-2 border-t border-foreground/16 md:flex-1", list.length > 4 ? "md:auto-rows-fr lg:grid-cols-3" : "md:auto-rows-fr")}>
          {list.map((idea, i) => <Idea key={idea.pieces.map(({ id }) => id).join()} idea={idea} season={season} place={i} />)}
        </ul>
      )}
    </section>
  );
}

function Idea({ idea, season, place }: { idea: OutfitIdea; season: Season; place: number }) {
  const outfits = useOutfits();
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const worn = WEAR_ORDER.flatMap((type) => idea.pieces.filter((piece) => piece.type === type));
  const ids = idea.pieces.map(({ id }) => id);
  const name = paletteName(worn);
  const saved = outfits.status === "ready" ? outfits.data.find((outfit) => outfit.season === season && sameOutfit(outfit.itemIds, ids)) : undefined;

  /** Pressing it again takes the outfit out. */
  async function toggle() {
    if (state === "saving") return;
    setState("saving");
    try {
      if (saved) await closet.removeOutfit(saved.id);
      else await closet.saveOutfit({ itemIds: ids, season });
      setState("idle");
    } catch (error) {
      console.error("Could not save the outfit", error);
      setState("failed");
    }
  }

  return (
    <li className="kombi-idea group relative flex min-h-[20rem] flex-col" style={{ animationDelay: `${350 + place * 70}ms` }}>
      <NavLink href={routes.combine(season, ids, "outfit")} className="flex flex-1 flex-col -outline-offset-4">
        <span className="grid min-h-0 flex-1 place-items-center pb-3 pt-11 transition-[scale] duration-(--motion-slow) ease-kombi group-hover:scale-[1.04] motion-reduce:transition-none">
          <OutfitFigure pieces={worn} className="[--figure-height:min(13rem,26svh)] md:[--figure-height:min(17rem,27svh)]" />
        </span>
        <span className="block p-4 pt-2 text-caption">
          <span aria-hidden="true" className="mb-2 flex gap-1">{worn.map(({ id, color }) => <span key={id} className="size-3 rounded-full" style={{ background: color }} />)}</span>
          <span className="block font-medium">{name}</span>
          <span className="block text-muted-foreground">{idea.reason}</span>
          <span className="sr-only">With {worn.map((piece) => piece.name).join(", ")}</span>
        </span>
      </NavLink>
      <button type="button" onClick={toggle} className={cn("absolute right-1 top-1 inline-flex min-h-touch items-center gap-1.5 rounded-lg px-3 text-caption transition-colors duration-(--motion-fast) hover:text-foreground", !saved && "text-muted-foreground")}>
        <Icon name={saved ? "check" : "plus"} className="size-3.5" />{state === "failed" ? "Try again" : saved ? "Saved" : "Save"}<span className="sr-only">{name}</span>
      </button>
    </li>
  );
}
