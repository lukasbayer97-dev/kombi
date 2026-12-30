"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PiecePicture } from "@/components/outfit/piece-picture";
import { Icon } from "@/components/ui/icons";
import type { Item } from "@/lib/data/types";
import { DURATION, EASE } from "@/lib/motion";
import { VIEW_NAMES, viewsOf, type View } from "@/lib/pieces/picture";
import type { Ground } from "@/lib/skies";
import { cn } from "@/lib/utils";
import type { Note } from "./clothes-grid";

type Source = () => { cell: DOMRect; picture: DOMRect } | null;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const GROW: KeyframeAnimationOptions = { duration: 900, easing: `cubic-bezier(${EASE.join()})`, fill: "both" };

/** An open piece. Its square grows until it fills the window in the color of the page, and shrinks back when it closes. */
export function PieceDetail({ item, place, ground, accent, note, source, actions, beside, onClosed }: {
  item: Item;
  /** Which one of how many. */
  place: string;
  ground: Ground;
  /** The color of the square while it is pointed at. */
  accent: string;
  note?: Note;
  /** Where the square is now. Must be stable, or the piece opens again. */
  source: Source;
  actions: (item: Item, leave: (then: () => void) => void) => React.ReactNode;
  beside?: React.ReactNode;
  onClosed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const color = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const [shown, setShown] = useState(false);
  const [view, setView] = useState<View>("front");
  const views = viewsOf(item);

  /** The window and the piece as they look in the square. */
  const small = useCallback(() => {
    const from = source();
    const node = figure.current;
    if (!from || !node || calm()) return null;
    const now = node.getBoundingClientRect();
    const { cell, picture } = from;
    return {
      window: `inset(${cell.top}px ${innerWidth - cell.right}px ${innerHeight - cell.bottom}px ${cell.left}px)`,
      figure: `translate3d(${picture.left - now.left}px, ${picture.top - now.top}px, 0) scale(${picture.width / now.width})`,
    };
  }, [source]);

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node?.open) node?.showModal();
    // The first Tab then goes to Close, and nobody sees a ring they did not ask for.
    node?.focus({ preventScroll: true });
    const from = small();
    const running = from ? [color.current?.animate({ clipPath: [from.window, "inset(0px)"], backgroundColor: [accent, "var(--background)"] }, GROW), figure.current?.animate({ transform: [from.figure, "none"] }, GROW)] : [];
    const frame = requestAnimationFrame(() => setShown(true));
    return () => {
      cancelAnimationFrame(frame);
      running.forEach((animation) => animation?.cancel());
    };
  }, [small, accent]);

  /** Closing the dialog itself gives the focus back to the name it was opened from. */
  function done() {
    const node = dialog.current;
    onClosed();
    node?.close();
  }

  function close() {
    if (busy.current) return;
    busy.current = true;
    setShown(false);
    [color, figure].forEach(({ current }) => current?.getAnimations().forEach((animation) => animation.finish()));
    const to = small();
    if (!to) return done();
    color.current?.animate({ clipPath: ["inset(0px)", to.window] }, { ...GROW, duration: 720 });
    figure.current?.animate({ transform: ["none", to.figure] }, { ...GROW, duration: 720 }).finished.then(done, () => {});
  }

  /** Lets go of the piece and goes on. */
  const [next, setNext] = useState<{ then: () => void } | null>(null);
  const leave = (then: () => void) => setNext((old) => old ?? { then });
  useEffect(() => {
    const node = dialog.current;
    if (!next || !node || busy.current) return;
    busy.current = true;
    if (calm()) return next.then();
    node.animate({ opacity: [1, 0] }, { duration: DURATION.fast * 1000, easing: "ease-in", fill: "both" }).finished.then(next.then, () => {});
  }, [next]);

  return (
    <dialog
      ref={dialog}
      role="dialog"
      aria-label={item.name}
      tabIndex={-1}
      data-ground={ground}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-y-auto overflow-x-clip bg-transparent outline-none backdrop:bg-transparent"
      onCancel={(event) => { event.preventDefault(); close(); }}
    >
      <div ref={color} aria-hidden="true" className="fixed inset-0 bg-background" onClick={close} />
      <button type="button" onClick={close} className={cn("fixed right-3 top-3 z-10 inline-flex min-h-touch items-center gap-2 rounded-lg bg-background px-3 text-body transition-opacity duration-(--motion-base) md:right-6 md:top-4", shown ? "delay-500" : "opacity-0")}>
        Close <Icon name="remove" />
      </button>
      <div className={cn("pointer-events-none relative grid min-h-full", beside ? "content-start md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : "content-center")}>
        <div className={beside ? "flex flex-col items-center justify-center gap-5 px-gutter pb-10 pt-14 md:sticky md:top-0 md:h-svh md:gap-6 md:pb-8" : "mx-auto grid w-full max-w-5xl content-center items-center gap-6 px-gutter py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:gap-12"}>
        <div ref={figure} className={cn("mx-auto aspect-[200/310] origin-top-left", beside ? "h-[min(38svh,24rem)] md:h-[min(54svh,38rem,50vw)]" : "h-[min(46svh,34rem)] md:h-[min(74svh,42rem)]")}>
          <div key={view} className={cn(view !== "front" && "animate-in fade-in zoom-in-95 [animation-duration:var(--motion-base)] motion-reduce:animate-none")}><PiecePicture item={item} view={view} centered /></div>
        </div>
        <div className={cn("pointer-events-auto flex flex-col items-center gap-2 text-center transition-[opacity,translate] duration-(--motion-base) ease-kombi motion-reduce:transition-none", !beside && "md:items-start md:text-left", shown ? "delay-300" : "translate-y-3 opacity-0")}>
          <p className="text-caption tabular-nums text-muted-foreground">{place}</p>
          <h2 className="text-title font-medium">{item.name}</h2>
          <ul className="text-body text-muted-foreground">{note?.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>
          {views.length > 1 && (
            <div role="group" aria-label="Side to show" className="flex gap-6">
              {views.map((name) => (
                <button key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)} className={cn("relative min-h-touch text-body transition-colors duration-(--motion-fast) hover:text-foreground", view === name ? "text-foreground" : "text-muted-foreground")}>
                  {VIEW_NAMES[name]}
                  <span aria-hidden="true" className={cn("absolute inset-x-0 bottom-2 h-px origin-left bg-foreground transition-transform duration-(--motion-base) motion-reduce:transition-none", view === name ? "scale-x-100" : "scale-x-0")} />
                </button>
              ))}
            </div>
          )}
          <div className={cn("mt-3 flex flex-wrap justify-center gap-3", !beside && "md:justify-start")}>{actions(item, leave)}</div>
        </div>
        </div>
        {beside && <div className={cn("pointer-events-auto transition-opacity duration-(--motion-base) motion-reduce:transition-none", shown ? "delay-200" : "opacity-0")}>{beside}</div>}
      </div>
    </dialog>
  );
}
