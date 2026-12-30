"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ClosetError, MessageScreen } from "@/components/closet/screens";
import { ClothesGrid, type Note } from "@/components/closet/clothes-grid";
import { BackLink } from "@/components/navigation/back-link";
import { useNavigate, useOwnGround } from "@/components/navigation/page-transition";
import { Button, ButtonLink } from "@/components/ui/button";
import { closet, type Item, type ItemType, type Outfit, type Season } from "@/lib/data";
import { useItems, useOutfits } from "@/lib/data/use-closet";
import { isComplete, shuffle, suggest } from "@/lib/engine";
import { DURATION, EASE, EASE_AWAY } from "@/lib/motion";
import { readOutfit, readShown, sameOutfit, WEAR_ORDER, withPiece } from "@/lib/outfit-state";
import { PIECE_NAMES, routes, SEASON_NAMES, TYPE_NAMES } from "@/lib/routes";
import { labelOf } from "@/lib/sizes";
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
  const from = params.get("edit");
  const editing = outfits.status === "ready" ? outfits.data.find(({ id }) => id === from) : undefined;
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
    window.history.pushState(null, "", routes.combine(season, next.map(({ id }) => id), show, from ?? undefined));
    if (focus) window.scrollTo({ top: 0 });
  }

  const worn = shown === "outfit" ? undefined : outfit.find(({ type }) => type === shown);
  const whole = shown === "outfit";
  const complete = isComplete(all, outfit, season);
  // Choosing happens on the color of the season. The whole outfit stands on white.
  useOwnGround(whole ? undefined : season);
  const [first] = outfit;

  return (
    <div data-white={whole || undefined} className={cn("flex flex-1 flex-col", whole && "pb-6")}>
      <div className="px-gutter"><BackLink {...(from ? { href: routes.outfit(from), label: "Outfits" } : first ? { href: routes.closet(season, first.type, first.id), label: first.name } : { href: routes.season(season), label: SEASON_NAMES[season] })} /></div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-gutter">
        <h1 tabIndex={-1} className="text-title font-medium">{SEASON_NAMES[season]} outfit</h1>
        <div className="flex gap-2 sm:gap-3">
          <Button variant="secondary" icon="shuffle" compact onClick={() => go(shuffle(all, outfit, season), "outfit", "New outfit", false)}>Shuffle</Button>
          <SaveButton editing={editing} season={season} ids={ids} complete={complete} main={whole} onSaved={() => { if (!whole) go(outfit, "outfit", "", false); }} />
        </div>
      </div>

      <ul key={String(whole)} aria-label="Your outfit" className={cn("relative mx-auto flex w-full justify-center px-gutter", whole ? "my-auto max-w-6xl flex-wrap gap-x-3 gap-y-4 py-6 sm:flex-nowrap sm:gap-6" : "mt-1 max-w-xl gap-0.5 min-[375px]:gap-2 sm:gap-8")}>
        {WEAR_ORDER.map((type, i) => {
          const item = outfit.find((piece) => piece.type === type);
          const current = shown === type;
          if (whole && !item) return null;
          return (
            <li key={type} className={cn("min-w-0", whole ? "w-[28%] sm:w-auto sm:max-w-52 sm:flex-1" : "max-w-20 flex-1")}>
              <button
                type="button"
                aria-current={current || undefined}
                aria-label={item ? `${PIECE_NAMES[type]}: ${item.name}. Swap or remove` : `Choose ${TYPE_NAMES[type].toLowerCase()}`}
                className="group block w-full text-caption"
                onClick={() => go(outfit, type)}
              >
                {item && whole ? <Arriving item={item} place={i} /> : item ? (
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
        <div className="flex flex-col items-center gap-3 px-gutter pb-section"><h2 ref={status} tabIndex={-1} className="text-center text-body text-muted-foreground outline-none">{complete ? "Choose a piece to swap or remove it." : "Something is still missing."}</h2>{!complete && <Button icon="forward" onClick={() => go(outfit, undefined)}>Continue</Button>}</div>
      ) : (
        <>
          <div className="mb-2 flex min-h-touch flex-wrap items-center justify-center gap-x-3 px-gutter text-center">
            <h2 ref={status} tabIndex={-1} className="text-body text-muted-foreground outline-none">{worn ? worn.name : `Choose ${TYPE_NAMES[shown].toLowerCase()}`}</h2>
            {worn && <Button variant="quiet" icon="remove" onClick={() => go(outfit.filter((piece) => piece !== worn), outfit.length > 1 ? shown : undefined, `${worn.name} removed`)}>Remove</Button>}
            {!worn && complete && <Button variant="secondary" icon="forward" onClick={() => go(outfit, "outfit")}>See outfit</Button>}
          </div>
          <Choices key={key} season={season} all={all} outfit={outfit} type={shown} swapping={worn !== undefined} onChoose={(item) => go(withPiece(outfit, item), undefined, `${item.name} added`)} />
        </>
      )}
      <p role="status" className="sr-only">{announcement}</p>
    </div>
  );
}

/** When the piece changes, the old one lifts off and the next one settles, one place after the other. */
function Arriving({ item, place }: { item: Item; place: number }) {
  const wait = place * 0.07;
  return (
    <span className="grid">
      <AnimatePresence>
        <motion.span
          key={item.id}
          className="block [grid-area:1/1]"
          initial={{ opacity: 0, y: 36, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: DURATION.slow, ease: EASE, delay: wait + 0.14 } }}
          exit={{ opacity: 0, y: -28, transition: { duration: DURATION.base * 0.7, ease: EASE_AWAY, delay: wait } }}
        >
          <PiecePicture item={item} />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Choices({ season, all, outfit, type, swapping, onChoose }: { season: Season; all: Item[]; outfit: Item[]; type: ItemType; swapping: boolean; onChoose: (item: Item) => void }) {
  const { list, matches } = useMemo(() => suggest(all, outfit, season, type), [all, outfit, season, type]);
  const items = useMemo(() => list.map(({ item }) => item), [list]);
  const notes = useMemo(() => new Map<string, Note>(list.map(({ item, reason, score }, i) => [item.id, { corner: matches && i === 0 ? "Best match" : `${score}%`, line: reason, details: [reason, `${score}% match`, labelOf(item)].filter((line) => line !== undefined) }])), [list, matches]);
  const names = TYPE_NAMES[type].toLowerCase();

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-gutter py-6 text-center">
        <p className="text-body text-muted-foreground">{swapping ? `No other ${names} for ${season}.` : `No ${names} for ${season} yet.`}</p>
        <ButtonLink href={routes.add(season, type)} icon="plus" className="mt-4">Add clothes</ButtonLink>
      </div>
    );
  }

  return (
    <>
      {!matches && <p className="mb-3 px-gutter text-center text-caption text-muted-foreground">{`Nothing matches well. ${items.length === 1 ? "This comes" : "These come"} closest.`}</p>}
      <ClothesGrid
        items={items}
        season={season}
        className="kombi-rise min-h-[22rem] flex-1"
        label={`${matches ? "Suggested" : "Closest"} ${names}`}
        notes={notes}
        actions={(item, leave) => (
          <Button icon={swapping ? "swap" : "plus"} onClick={() => leave(() => onChoose(item))}>{swapping ? "Swap" : "Add to outfit"}</Button>
        )}
      />
    </>
  );
}

function SaveButton({ editing, season, ids, complete, main, onSaved }: { /** The outfit is on show, so saving is the next step. */ main: boolean; editing?: Outfit; season: Season; ids: string[]; complete: boolean; onSaved: () => void }) {
  const outfits = useOutfits();
  const navigate = useNavigate();
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const saved = outfits.status === "ready" && outfits.data.find((outfit) => outfit.season === season && sameOutfit(outfit.itemIds, ids));

  if (saved) return <ButtonLink href={routes.outfit(saved.id)} variant="secondary" icon="check" compact><span role="status">Saved</span></ButtonLink>;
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

  return <Button variant={main ? "primary" : "secondary"} icon="check" compact onClick={save}>{state === "failed" ? "Not saved. Try again" : editing ? "Save changes" : "Save"}</Button>;
}
