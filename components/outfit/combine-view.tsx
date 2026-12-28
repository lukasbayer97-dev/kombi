"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ClosetError, MessageScreen, textActionClass, TextLink } from "@/components/closet/screens";
import { Pieces, type Notes } from "@/components/closet/pieces";
import { useNavigate } from "@/components/navigation/page-transition";
import { SkySpot } from "@/components/sky/sky-spot";
import { closet, type Item, type ItemType, type Outfit, type Season } from "@/lib/data";
import { useItems, useOutfits } from "@/lib/data/use-closet";
import { isComplete, shuffle, suggest } from "@/lib/engine";
import { readOutfit, readShown, sameOutfit, WEAR_ORDER, withPiece } from "@/lib/outfit-state";
import { PIECE_NAMES, routes, SEASON_NAMES, TYPE_NAMES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { PiecePicture } from "./piece-picture";

export function CombineView({ season }: { season: Season }) {
  const items = useItems();
  const itemsParam = useSearchParams().get("items");
  const data = items.status === "ready" ? items.data : null;
  const outfit = useMemo(() => (data ? readOutfit(data, season, itemsParam) : []), [data, season, itemsParam]);

  if (items.status === "error") return <div className="px-gutter pt-6"><ClosetError /></div>;
  if (!data) return <p role="status" className="px-gutter pt-6 text-body text-muted-foreground">Opening your closet…</p>;
  if (outfit.length === 0) {
    return <MessageScreen title="Start with one piece" text="Pick something you want to wear. Kombi suggests what goes with it." action={{ href: routes.season(season), label: `See ${season} clothes` }} />;
  }
  return <Combine season={season} all={data} outfit={outfit} />;
}

function Combine({ season, all, outfit }: { season: Season; all: Item[]; outfit: Item[] }) {
  const params = useSearchParams();
  const shown = readShown(outfit, params.get("show"));
  const outfits = useOutfits();
  const editing = outfits.status === "ready" ? outfits.data.find(({ id }) => id === params.get("edit")) : undefined;
  const status = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);
  const [announcement, setAnnouncement] = useState("");
  const ids = outfit.map(({ id }) => id);
  const key = `${ids.join()}|${shown}`;

  // Choosing a piece removes the button that was pressed, so focus moves on to what comes next.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const frame = requestAnimationFrame(() => status.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [key]);

  /** Every change is a step in the browser history, so back undoes it. */
  function go(next: Item[], show: ItemType | "outfit" | undefined, message = "", focus = true) {
    moveFocus.current = focus;
    setAnnouncement(message);
    window.history.pushState(null, "", routes.combine(season, next.map(({ id }) => id), show, params.get("edit") ?? undefined));
    if (focus) window.scrollTo({ top: 0 });
  }

  const worn = shown === "outfit" ? undefined : outfit.find(({ type }) => type === shown);
  const whole = shown === "outfit";
  const complete = isComplete(all, outfit, season);

  return (
    <div className="flex flex-1 flex-col pb-6 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-x-8 px-gutter">
        <h1 tabIndex={-1} className="text-title font-medium">{SEASON_NAMES[season]} outfit</h1>
        <div className="flex gap-6">
          <button type="button" className={textActionClass} onClick={() => go(shuffle(all, outfit, season), "outfit", "New outfit", false)}>Shuffle</button>
          <SaveButton editing={editing} season={season} ids={ids} complete={complete} onSaved={() => { if (!whole) go(outfit, "outfit", "", false); }} />
        </div>
      </div>

      <ul aria-label="Your outfit" className={cn("relative mx-auto flex w-full justify-center px-gutter", whole ? "my-auto max-w-6xl flex-wrap gap-x-3 gap-y-4 py-6 sm:flex-nowrap sm:gap-6" : "mt-3 max-w-xl gap-2 sm:gap-5")}>
        {whole && <li aria-hidden="true" className="absolute -inset-x-16 -inset-y-10 -z-10"><SkySpot season={season} hour={1} strength={0.45} soft={110} className="h-full" /></li>}
        {WEAR_ORDER.map((type) => {
          const item = outfit.find((piece) => piece.type === type);
          const current = shown === type;
          if (whole && !item) return null;
          return (
            <li key={type} className={cn("min-w-0", whole ? "w-[28%] sm:w-auto sm:max-w-52 sm:flex-1" : "max-w-24 flex-1")}>
              <button
                type="button"
                aria-current={current || undefined}
                aria-label={item ? `${PIECE_NAMES[type]}: ${item.name}. Swap or remove` : `Choose ${TYPE_NAMES[type].toLowerCase()}`}
                className="group block w-full text-caption"
                onClick={() => go(outfit, type)}
              >
                {item ? (
                  <span key={item.id} className="block animate-in fade-in zoom-in-95 [animation-duration:var(--motion-slow)] motion-reduce:animate-none"><PiecePicture item={item} /></span>
                ) : (
                  <span aria-hidden="true" className="grid aspect-[200/310] w-full place-items-center text-muted-foreground transition-colors duration-(--motion-fast) group-hover:text-foreground">
                    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"><path d="M8 2v12M2 8h12" /></svg>
                  </span>
                )}
                <span className={cn("relative mt-1 inline-flex min-h-8 max-w-full items-center transition-colors duration-(--motion-fast) group-hover:text-foreground", current || whole ? "text-foreground" : "text-muted-foreground", current && "font-medium")}>
                  <span className={whole ? "text-balance text-center" : "truncate"}>{whole && item ? item.name : PIECE_NAMES[type]}</span>
                  <span aria-hidden="true" className={cn("absolute inset-x-0 bottom-1 h-px bg-foreground transition-transform duration-(--motion-base) motion-reduce:transition-none", current ? "scale-x-100" : "scale-x-0")} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {shown === "outfit" ? (
        <h2 ref={status} tabIndex={-1} className="px-gutter pb-section text-center text-body text-muted-foreground outline-none">{complete ? "Choose a piece to swap or remove it." : "Something is still missing."}{!complete && <> <button type="button" className={textActionClass} onClick={() => go(outfit, undefined)}>Continue</button></>}</h2>
      ) : (
        <>
          <div className="mt-2 flex min-h-touch flex-wrap items-center justify-center gap-x-6 px-gutter text-center">
            <h2 ref={status} tabIndex={-1} className="text-body text-muted-foreground outline-none">{worn ? worn.name : `Choose ${TYPE_NAMES[shown].toLowerCase()}`}</h2>
            {worn && <button type="button" className={textActionClass} onClick={() => go(outfit.filter((piece) => piece !== worn), outfit.length > 1 ? shown : undefined, `${worn.name} removed`)}>Remove</button>}
            {!worn && complete && <button type="button" className={textActionClass} onClick={() => go(outfit, "outfit")}>See outfit</button>}
          </div>
          <Choices key={key} season={season} all={all} outfit={outfit} type={shown} swapping={worn !== undefined} onChoose={(item) => go(withPiece(outfit, item), undefined, `${item.name} added`)} />
        </>
      )}
      <p role="status" className="sr-only">{announcement}</p>
    </div>
  );
}

function Choices({ season, all, outfit, type, swapping, onChoose }: { season: Season; all: Item[]; outfit: Item[]; type: ItemType; swapping: boolean; onChoose: (item: Item) => void }) {
  const { list, matches } = useMemo(() => suggest(all, outfit, season, type), [all, outfit, season, type]);
  const items = useMemo(() => list.map(({ item }) => item), [list]);
  const notes: Notes = useMemo(() => new Map(list.map(({ item, reason, score }) => [item.id, { description: reason, details: [`Match ${score} of 100`] }])), [list]);
  const names = TYPE_NAMES[type].toLowerCase();

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-gutter py-6 text-center">
        <p className="text-body text-muted-foreground">{swapping ? `No other ${names} for ${season}.` : `No ${names} for ${season} yet.`}</p>
        <TextLink href={routes.add(season, type)}>Add clothes</TextLink>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-center">
      <Pieces
        all={items}
        season={season}
        hour={0.4 + Math.min(outfit.length, 3) * 0.15}
        type={type}
        label={`${matches ? "Suggested" : "Closest"} ${names}`}
        caption={matches ? "Best match first" : `Nothing matches well. ${items.length === 1 ? "This comes" : "These come"} closest.`}
        notes={notes}
        maxHeight={290}
        actions={({ id }) => (
          <button
            type="button"
            className={textActionClass}
            onClick={() => {
              const item = items.find((piece) => piece.id === id);
              if (item) onChoose(item);
            }}
          >
            {swapping ? "Swap" : "Add to outfit"}
          </button>
        )}
      />
    </div>
  );
}

function SaveButton({ editing, season, ids, complete, onSaved }: { editing?: Outfit; season: Season; ids: string[]; complete: boolean; onSaved: () => void }) {
  const outfits = useOutfits();
  const navigate = useNavigate();
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const saved = outfits.status === "ready" && outfits.data.find((outfit) => outfit.season === season && sameOutfit(outfit.itemIds, ids));

  if (saved) return <TextLink href={routes.outfit(saved.id)}><span role="status">Saved</span></TextLink>;
  if (!complete) return null;

  async function save() {
    if (state === "saving") return;
    setState("saving");
    try {
      if (editing) {
        await closet.updateOutfit(editing.id, ids);
        return navigate(routes.outfit(editing.id));
      }
      await closet.saveOutfit({ itemIds: ids, season });
      setState("idle");
      onSaved();
    } catch (error) {
      console.error("Could not save the outfit", error);
      setState("failed");
    }
  }

  return <button type="button" className={cn(textActionClass, "font-medium")} onClick={save}>{state === "failed" ? "Not saved. Try again" : editing ? "Save changes" : "Save"}</button>;
}
