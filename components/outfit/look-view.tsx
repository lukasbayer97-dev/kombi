"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Item } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import { FIGURE_RATIO, OutfitFigure, spotOf } from "./outfit-figure";

const GROW = { duration: 1050, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "both" } as const;

/** The outfit in front, large, with a numbered dot on every piece. It grows out of its place in the ring. */
export function LookView({ label, name, pieces, from, hot, onHot, onPin, onClosed }: {
  label: string;
  name: string;
  pieces: readonly Item[];
  /** The outfit in the ring that this one grows out of. */
  from: () => Element | null | undefined;
  hot: string | null;
  onHot: (id: string | null) => void;
  onPin: (id: string) => void;
  onClosed: () => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);
  const origin = useRef(from);

  useLayoutEffect(() => {
    const node = figure.current;
    const space = area.current;
    if (!node || !space) return;
    const fit = () => node.style.setProperty("--figure-height", `${Math.max(160, Math.min(space.clientHeight, space.clientWidth / FIGURE_RATIO / 1.08))}px`);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(space);
    const start = placeBefore(node, origin.current());
    if (start) node.animate([{ transform: start }, { transform: "none" }], { ...GROW, fill: "backwards" });
    close.current?.focus({ preventScroll: true });
    return () => watch.disconnect();
  }, []);

  function leave() {
    if (leaving) return;
    const node = figure.current;
    const end = node && placeBefore(node, origin.current());
    if (!node || !end) return onClosed();
    setLeaving(true);
    node.animate([{ transform: "none" }, { transform: end }], { ...GROW, duration: 760 }).finished.then(onClosed, onClosed);
  }

  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") leave(); };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  });

  return (
    <div role="group" aria-label={`${label}: ${name}`} className="absolute inset-0 z-40" onClick={(event) => { if (!(event.target as Element).closest("button")) leave(); }}>
      <div className={cn("absolute inset-x-0 top-0 z-10 flex items-start justify-between px-5 pt-1 transition-opacity duration-(--motion-base) md:px-8 md:pt-3", leaving && "opacity-0")}>
        <p className="animate-in fade-in [animation-duration:var(--motion-slow)] motion-reduce:animate-none"><span className="block text-caption tabular-nums">{label}</span><span className="block text-body">{name}</span></p>
        <button ref={close} type="button" onClick={leave} aria-label="Close" className="group grid size-12 place-items-center rounded-full border border-foreground/25 bg-background/60 backdrop-blur-sm transition-colors duration-(--motion-fast) hover:border-foreground">
          <svg viewBox="0 0 24 24" className="size-4 transition-transform duration-(--motion-slow) ease-kombi group-hover:rotate-90 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
      </div>
      <div ref={area} className="absolute inset-x-4 bottom-12 top-16 flex items-end justify-center md:inset-x-12">
        <div ref={figure} className="origin-bottom-left">
          <OutfitFigure pieces={pieces}>
            {pieces.map((piece, i) => {
              const { pin: [x, y] } = spotOf(piece.type, pieces);
              return (
                <button
                  key={piece.id}
                  type="button"
                  aria-label={`${i + 1}: ${piece.name}`}
                  data-hot={hot === piece.id || undefined}
                  className={cn("kombi-pin group absolute z-10 -ml-[22px] -mt-[22px] grid size-11 place-items-center rounded-full outline-none transition-opacity duration-(--motion-fast) hover:z-20 focus-visible:z-20 data-hot:z-20", leaving && "opacity-0")}
                  style={{ left: `${x}%`, top: `${y}%`, "--pin": i } as React.CSSProperties}
                  onClick={() => onPin(piece.id)}
                  onPointerEnter={(event) => { if (event.pointerType === "mouse") onHot(piece.id); }}
                  onPointerLeave={(event) => { if (event.pointerType === "mouse") onHot(null); }}
                  onFocus={() => onHot(piece.id)}
                  onBlur={() => onHot(null)}
                >
                  <span className="kombi-pin-dot relative grid size-6 place-items-center rounded-full bg-background/90 text-caption font-medium tabular-nums shadow-[0_4px_14px_-4px_rgb(0_0_0/0.35)] group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring group-data-hot:bg-foreground group-data-hot:text-background">{i + 1}</span>
                  <span aria-hidden="true" className={cn("pointer-events-none absolute top-1/2 w-max max-w-52 -translate-y-1/2 truncate rounded-full bg-background/90 px-3 py-1.5 text-caption opacity-0 shadow-[0_10px_26px_-12px_rgb(0_0_0/0.4)] backdrop-blur-md transition-opacity duration-(--motion-base) group-data-hot:opacity-100", x > 60 ? "right-[calc(100%-6px)]" : "left-[calc(100%-6px)]")}>{piece.name}</span>
                </button>
              );
            })}
          </OutfitFigure>
        </div>
      </div>
      <p className={cn("pointer-events-none absolute inset-x-0 bottom-3 text-center text-caption animate-in fade-in fill-mode-backwards delay-1000 duration-1000 motion-reduce:animate-none", leaving && "invisible")}>Tap a dot to see the piece</p>
    </div>
  );
}

/** The transform that puts the large figure exactly on the one in the ring. */
function placeBefore(node: Element, target: Element | null | undefined) {
  if (!target || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const a = target.getBoundingClientRect();
  const b = node.getBoundingClientRect();
  return `translate3d(${a.left - b.left}px, ${a.bottom - b.bottom}px, 0) scale(${a.height / b.height})`;
}
