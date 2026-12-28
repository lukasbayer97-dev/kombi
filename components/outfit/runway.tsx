"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/form/confirm-dialog";
import { SkySpot } from "@/components/sky/sky-spot";
import { closet } from "@/lib/data";
import type { Item, Outfit } from "@/lib/data/types";
import { routes, SEASON_NAMES } from "@/lib/routes";
import { figureHeight, limitPlace, linePose, outfitAt, placeOf, placesAround, ringPose, settle, spring, turns, type Spring } from "@/lib/runway";
import { cn } from "@/lib/utils";
import { LookPanel } from "./look-panel";
import { LookView } from "./look-view";
import { OutfitFigure } from "./outfit-figure";
import { RunwayCursor } from "./runway-cursor";

export type Look = { outfit: Outfit; pieces: Item[] };

const PER_LOOK = 5000;
/** More outfits than this get a counter instead of one line each. */
const MAX_TICKS = 8;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const number = (index: number) => String(index + 1).padStart(2, "0");

/** Saved outfits on a turning ring, or in a line on a phone. */
export function Runway({ looks, startId }: { looks: Look[]; startId?: string }) {
  const count = looks.length;
  const [place, setPlace] = useState(() => Math.max(0, looks.findIndex(({ outfit }) => outfit.id === startId)));
  const [dragging, setDragging] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const [reveal, setReveal] = useState(0);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);

  const stage = useRef<HTMLDivElement>(null);
  const bodies = useRef(new Map<number, HTMLElement>());
  const goal = useRef(place);
  const kick = useRef(() => {});
  const drag = useRef<{ id: number; x: number; y: number; start: number; active: boolean; samples: { x: number; time: number }[] } | null>(null);
  const suppress = useRef(false);
  const returnFocus = useRef(false);

  const index = outfitAt(place, count);
  const look = looks[index]!;
  const places = placesAround(place, count);
  const nameOf = ({ outfit }: Look) => `${SEASON_NAMES[outfit.season]} outfit`;

  const moveTo = useCallback((next: number) => {
    const to = limitPlace(next, count);
    goal.current = to;
    setPlace(to);
    setZoomed(false);
    setHot(null);
    kick.current();
  }, [count]);

  // The motion runs outside React: one spring for the ring, one per outfit for the line.
  useLayoutEffect(() => {
    const area = stage.current;
    if (!area) return;
    const still = calm();
    const wide = matchMedia("(min-width: 48rem)");
    const ring: Spring = { at: goal.current - (still || !turns(count) ? 0 : 1.15), speed: 0 };
    const line = new Map<number, Spring & { goal: number }>();
    let frame = 0;
    let last = 0;

    function draw(seconds: number) {
      const width = area!.clientWidth;
      const height = area!.clientHeight;
      area!.style.setProperty("--figure-height", `${figureHeight(width, height, wide.matches)}px`);
      let settled = true;
      if (still) Object.assign(ring, { at: goal.current, speed: 0 });
      else settled = spring(ring, goal.current, seconds);
      for (const place of line.keys()) if (!bodies.current.has(place)) line.delete(place);

      for (const [place, node] of bodies.current) {
        let slot = place - ring.at;
        if (!wide.matches) {
          const want = place - goal.current;
          let walker = line.get(place);
          if (!walker) line.set(place, (walker = { at: slot, speed: 0, goal: slot }));
          // Outfits further back start walking a little later.
          const delay = drag.current?.active ? 0.016 : 0.03 + 0.04 * Math.min(Math.max(want, 0), 4);
          walker.goal += (want - walker.goal) * (still ? 1 : 1 - Math.exp(-seconds / delay));
          if (Math.abs(want - walker.goal) < 0.0005) walker.goal = want;
          if (still) Object.assign(walker, { at: want, speed: 0 });
          else settled = spring(walker, walker.goal, seconds) && walker.goal === want && settled;
          slot = walker.at;
        }
        const pose = wide.matches ? ringPose(slot, width, height) : linePose(slot, width);
        node.style.transform = `translate3d(${pose.x.toFixed(2)}px, ${(-pose.bottom).toFixed(2)}px, 0) translateX(-50%) scale(${pose.scale.toFixed(4)})`;
        node.style.opacity = pose.opacity.toFixed(3);
        node.style.zIndex = String(pose.z);
        node.style.filter = pose.blur > 0.05 ? `blur(${pose.blur.toFixed(1)}px)` : "";
        node.style.visibility = pose.opacity < 0.01 ? "hidden" : "";
      }
      return settled;
    }

    const tick = (now: number) => {
      const settled = draw(last ? Math.min(0.034, (now - last) / 1000) : 1 / 60);
      last = now;
      frame = settled ? 0 : requestAnimationFrame(tick);
      if (settled) last = 0;
    };
    kick.current = () => { frame ||= requestAnimationFrame(tick); };
    draw(0);
    kick.current();
    const watch = new ResizeObserver(() => { draw(0); kick.current(); });
    watch.observe(area);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      kick.current = () => {};
    };
  }, [count]);

  // Outfits that just joined at the back need a place before they are painted.
  useLayoutEffect(() => { kick.current(); }, [place]);

  // Only after the large view is gone can the ring take the focus again.
  useEffect(() => {
    if (zoomed || !returnFocus.current) return;
    returnFocus.current = false;
    stage.current?.focus({ preventScroll: true });
  }, [zoomed]);

  // The address names the outfit in front, so reload and the back button return to it.
  useEffect(() => {
    if (location.pathname.startsWith(routes.outfits)) window.history.replaceState(null, "", routes.outfit(look.outfit.id));
  }, [look.outfit.id]);

  useEffect(() => {
    if (!playing || dragging || zoomed) return;
    const timer = setTimeout(() => moveTo(count < 3 ? (place + 1) % count : place + 1), PER_LOOK);
    return () => clearTimeout(timer);
  }, [playing, dragging, zoomed, place, count, moveTo]);

  // Two fingers sideways on a trackpad. React listens passively, so this one is added by hand.
  useEffect(() => {
    const area = stage.current;
    if (!area) return;
    let sum = 0;
    let locked = 0;
    const wheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (event.timeStamp < locked) return;
      sum += event.deltaX;
      if (Math.abs(sum) <= 45) return;
      moveTo(goal.current + Math.sign(sum));
      sum = 0;
      locked = event.timeStamp + 520;
    };
    area.addEventListener("wheel", wheel, { passive: false });
    return () => area.removeEventListener("wheel", wheel);
  }, [moveTo]);

  const isRing = () => matchMedia("(min-width: 48rem)").matches;
  const unit = () => (isRing() ? Math.max(120, stage.current!.clientWidth * 0.3) : Math.max(90, stage.current!.clientWidth * 0.51));

  function pointerDown(event: React.PointerEvent) {
    if (zoomed || count < 2 || (event.pointerType === "mouse" && event.button !== 0)) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: goal.current, active: false, samples: [{ x: event.clientX, time: event.timeStamp }] };
  }

  function pointerMove(event: React.PointerEvent) {
    const now = drag.current;
    if (!now || now.id !== event.pointerId) return;
    const dx = event.clientX - now.x;
    const dy = event.clientY - now.y;
    if (!now.active) {
      if (Math.abs(dy) > 10 && Math.abs(dx) <= 1.2 * Math.abs(dy)) return void (drag.current = null);
      if (Math.abs(dx) <= 8 || Math.abs(dx) <= 1.2 * Math.abs(dy)) return;
      now.active = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    now.samples = [...now.samples.slice(-5), { x: event.clientX, time: event.timeStamp }];
    const at = now.start - dx / unit();
    goal.current = turns(count) ? Math.min(now.start + 3, Math.max(now.start - 3, at)) : Math.min(count - 0.7, Math.max(-0.3, at));
    kick.current();
  }

  function pointerEnd(event: React.PointerEvent) {
    const now = drag.current;
    if (!now || now.id !== event.pointerId) return;
    drag.current = null;
    if (!now.active) return;
    setDragging(false);
    suppress.current = true;
    setTimeout(() => { suppress.current = false; }, 60);
    const [first, last] = [now.samples[0]!, now.samples.at(-1)!];
    const speed = last.time > first.time ? (last.x - first.x) / (last.time - first.time) : 0;
    moveTo(settle({ start: now.start, now: goal.current, moved: event.clientX - now.x, speed, unit: unit(), ring: isRing() }));
  }

  async function remove() {
    setAsking(false);
    try {
      setFailed(false);
      await closet.removeOutfit(look.outfit.id);
      setZoomed(false);
    } catch (error) {
      console.error("Could not remove the outfit", error);
      setFailed(true);
    }
  }

  function closeView() {
    setZoomed(false);
    setHot(null);
    returnFocus.current = true;
  }

  const atStart = !turns(count) && index === 0;
  const atEnd = !turns(count) && index === count - 1;

  return (
    <div className="relative flex min-h-[38rem] flex-1 flex-col md:grid md:h-[calc(100svh-4.25rem)] md:min-h-[30rem] md:flex-none md:grid-cols-[minmax(0,1fr)_20rem] md:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_23.75rem]">
      <div className="relative flex min-h-0 flex-1 flex-col pb-5 md:pb-0">
        <SkySpot season={look.outfit.season} hour={zoomed ? 0.9 : 0.55} strength={0.45} soft={120} className="absolute -left-32 -right-32 bottom-6 top-0 md:bottom-16" />
        <h1 tabIndex={-1} className={cn("relative px-gutter pt-2 text-title font-medium transition-opacity duration-(--motion-base)", zoomed && "opacity-0")}>Outfits</h1>
        <p className="sr-only" aria-live="polite">{`Look ${index + 1} of ${count}: ${nameOf(look)}`}</p>

        <div
          ref={stage}
          role="region"
          aria-roledescription="carousel"
          aria-label="Outfits. Use the arrow keys to look around."
          tabIndex={0}
          inert={zoomed}
          className={cn("relative min-h-0 flex-1 touch-pan-y select-none overflow-clip outline-offset-[-4px] transition-opacity duration-(--motion-base)", zoomed && "opacity-0", count > 1 && (dragging ? "cursor-grabbing" : "cursor-grab"))}
          onKeyDown={(event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            moveTo(place + (event.key === "ArrowRight" ? 1 : -1));
          }}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerEnd}
          onPointerCancel={pointerEnd}
          onClickCapture={(event) => { if (suppress.current) event.stopPropagation(); }}
        >
          {places.map((at) => {
            const body = looks[outfitAt(at, count)]!;
            const front = at === place;
            return (
              <div key={at} ref={(node) => { if (node) bodies.current.set(at, node); return () => { bodies.current.delete(at); }; }} className="absolute bottom-0 left-0 origin-bottom opacity-0 will-change-transform" aria-hidden={!front}>
                <button type="button" data-cursor={front ? "view" : "pick"} tabIndex={front ? 0 : -1} aria-label={front ? `View look: ${nameOf(body)}` : undefined} className="block cursor-[inherit] rounded-lg" onClick={() => { if (!front) return moveTo(at); setPlaying(false); setZoomed(true); }}>
                  <OutfitFigure pieces={body.pieces} />
                </button>
              </div>
            );
          })}
          <RunwayCursor dragging={dragging} />
        </div>

        {count > 1 && (
          <>
            <div className={cn("relative hidden items-center gap-3 px-8 lg:gap-5 pb-6 pt-1 transition-opacity duration-(--motion-base) md:flex", zoomed && "invisible opacity-0")}>
              <IconButton label="Previous look" disabled={atStart} onClick={() => moveTo(place - 1)}><svg viewBox="0 0 26 14" className="w-6 transition-transform duration-(--motion-base) group-hover:-translate-x-1" {...STROKE}><path d="M25 7H1M7 1 1 7l6 6" /></svg></IconButton>
              <div className="flex min-w-0 flex-1 gap-1.5">
                {count <= MAX_TICKS ? looks.map((tick, i) => (
                  <button key={tick.outfit.id} type="button" aria-current={i === index || undefined} aria-label={`Look ${i + 1}: ${nameOf(tick)}`} onClick={() => moveTo(placeOf(i, place, count))} className={cn("group flex h-11 min-w-5 flex-col justify-center gap-2 text-left text-caption tabular-nums transition-[flex-basis,color] duration-(--motion-slow) ease-kombi motion-reduce:transition-none", i === index ? "min-w-20 shrink-[4] basis-[11.875rem] text-foreground" : "shrink basis-11 text-foreground/75 hover:text-foreground")}>
                    <span className="relative h-0.5 w-full overflow-hidden bg-foreground/15"><Fill shown={i <= index} faint={i < index} timed={i === index && playing} key={i === index ? `${place}${playing}` : "idle"} /></span>
                    <span className="truncate">{number(i)}{i === index && <span className="ml-3">{nameOf(tick)}</span>}</span>
                  </button>
                )) : (
                  <div className="flex h-11 w-full max-w-md flex-col justify-center gap-2 text-caption tabular-nums">
                    <span className="relative h-0.5 w-full bg-foreground/15"><span className="absolute inset-0 origin-left bg-foreground transition-transform duration-(--motion-slow) ease-kombi motion-reduce:transition-none" style={{ transform: `scaleX(${(index + 1) / count})` }} /></span>
                    <span>{number(index)} / {number(count - 1)}<span className="ml-3">{nameOf(look)}</span></span>
                  </div>
                )}
              </div>
              <IconButton label="Autoplay" pressed={playing} onClick={() => setPlaying(!playing)}><svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden="true"><path d={playing ? "M6.5 4.5H10v15H6.5zM14 4.5h3.5v15H14z" : "M7 4.5v15l12.5-7.5z"} /></svg></IconButton>
              <IconButton label="Next look" disabled={atEnd} onClick={() => moveTo(place + 1)}><svg viewBox="0 0 26 14" className="w-6 transition-transform duration-(--motion-base) group-hover:translate-x-1" {...STROKE}><path d="M1 7h24M19 1l6 6-6 6" /></svg></IconButton>
            </div>
            <span aria-hidden="true" className={cn("absolute bottom-7 left-1/2 h-0.5 w-[min(140px,38%)] -translate-x-1/2 bg-foreground/15 md:hidden", zoomed && "invisible")}><span className="block h-full origin-left bg-foreground transition-transform duration-1000 ease-kombi motion-reduce:transition-none" style={{ transform: `scaleX(${(index + 1) / count})` }} /></span>
          </>
        )}

        {zoomed && (
          <LookView
            label={`Look ${number(index)}`}
            name={nameOf(look)}
            pieces={look.pieces}
            from={() => bodies.current.get(place)?.querySelector("button > span")}
            hot={hot}
            onHot={setHot}
            onPin={(id) => { setHot(id); setReveal((n) => n + 1); }}
            onClosed={closeView}
          />
        )}
      </div>

      <LookPanel outfit={look.outfit} pieces={look.pieces} hot={hot} reveal={reveal} onHot={setHot} onRemove={() => setAsking(true)} />
      {failed && <p role="alert" className="absolute inset-x-0 bottom-2 z-50 text-center text-caption">The outfit could not be removed. Please try again.</p>}
      <ConfirmDialog open={asking} title="Remove this outfit?" text="Your clothes stay in your closet." confirm="Remove" cancel="Keep it" onConfirm={() => void remove()} onClose={() => setAsking(false)} />
    </div>
  );
}

const STROKE = { fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function Fill({ shown, faint, timed }: { shown: boolean; faint: boolean; timed: boolean }) {
  return <span className={cn("absolute inset-0 origin-left bg-foreground transition-[transform,opacity] duration-(--motion-slow) ease-kombi motion-reduce:transition-none", shown ? "scale-x-100" : "scale-x-0", faint && "opacity-35", timed && "kombi-tick-fill")} />;
}

function IconButton({ label, pressed, disabled, onClick, children }: { label: string; pressed?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick} className="group relative grid size-11 shrink-0 place-items-center disabled:opacity-30">
      <span aria-hidden="true" className="absolute inset-0.5 scale-50 rounded-full border border-current opacity-0 transition-[scale,opacity] duration-(--motion-slow) ease-kombi group-hover:scale-100 group-hover:opacity-25 group-disabled:hidden motion-reduce:transition-none" />
      {children}
    </button>
  );
}
