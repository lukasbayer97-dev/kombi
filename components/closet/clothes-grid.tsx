"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PiecePicture } from "@/components/outfit/piece-picture";
import type { Item, Season } from "@/lib/data/types";
import { indexAt, nearest, squareSize } from "@/lib/pieces/grid";
import { stands } from "@/lib/pieces/picture";
import { accentBehind, needsLightText, waveGradient } from "@/lib/skies";
import { cn } from "@/lib/utils";
import { PieceDetail } from "./piece-detail";

/** What to say about a piece: a word in the corner of its square, a line under its name, and more once it is open. */
export type Note = { corner: string; line?: string; details: string[] };

type Square = { column: number; row: number };
const keyOf = ({ column, row }: Square) => `${column}:${row}`;

/** Seconds the grid needs to follow: a hand, a wheel, a throw, the keyboard. */
const FOLLOW = { hand: 0.03, wheel: 0.1, thrown: 0.26, steered: 0.22 } as const;
/** Seconds a thrown grid would keep its speed. */
const THROW = 0.26;
/** Pixels a pointer may slip before a click becomes a drag. */
const SLIP = 6;

/**
 * All pieces on an endless field of squares that moves in every direction.
 * The squares are only for eyes and pointers: screen readers and keyboards get
 * one button per piece, and the field glides to the piece in focus.
 */
export function ClothesGrid({ items, season, label, notes, className, startOpen, onOpen, actions, beside }: {
  /** Pieces of one type, the most important one first. It starts in the middle. */
  items: Item[];
  season: Season;
  label: string;
  notes: ReadonlyMap<string, Note>;
  className?: string;
  /** The piece that is open from the start. */
  startOpen?: string;
  onOpen?: (id: string | null) => void;
  /** Buttons for an open piece. `leave` closes it first and then goes on. */
  actions: (item: Item, leave: (then: () => void) => void) => React.ReactNode;
  /** What to show next to an open piece. */
  beside?: (item: Item) => React.ReactNode;
}) {
  const field = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const [view, setView] = useState({ width: 0, height: 0 });
  /** The square in the top left corner. */
  const [corner, setCorner] = useState<Square>({ column: 0, row: 0 });
  const [hot, setHot] = useState<Square | null>(null);
  const [open, setOpen] = useState<Square | null>(() => {
    const index = items.findIndex(({ id }) => id === startOpen);
    return index < 0 ? null : nearest(index, items.length, { x: 0.5, y: 0.5 });
  });
  const [current, setCurrent] = useState(0);
  const [explored, setExplored] = useState(false);
  const count = items.length;
  const side = squareSize(view.width);
  /** The place in the middle of the window, counted in squares, and where it is going. */
  const place = useRef({ x: 0.5, y: 0.5, toX: 0.5, toY: 0.5, follow: FOLLOW.wheel as number, frame: 0, last: 0 });
  const grab = useRef<{ id: number; x: number; y: number; fromX: number; fromY: number; moved: boolean; trail: { x: number; y: number; at: number }[] } | null>(null);
  const dragged = useRef(false);
  const steered = useRef<Square>({ column: 0, row: 0 });

  const draw = useCallback(() => {
    if (!layer.current || view.width === 0) return;
    const { x, y } = place.current;
    const sharp = devicePixelRatio || 1;
    const snap = (value: number) => Math.round(value * sharp) / sharp;
    layer.current.style.transform = `translate3d(${snap(view.width / 2 - x * side)}px, ${snap(view.height / 2 - y * side)}px, 0)`;
    const column = Math.floor(x - view.width / 2 / side);
    const row = Math.floor(y - view.height / 2 / side);
    setCorner((old) => (old.column === column && old.row === row ? old : { column, row }));
  }, [view, side]);

  const drawNow = useRef(draw);
  useLayoutEffect(() => {
    drawNow.current = draw;
    draw();
  }, [draw]);

  /** Glides to where the place is going. */
  const go = useCallback((x: number, y: number, follow: number) => {
    const p = place.current;
    Object.assign(p, { toX: x, toY: y, follow });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      Object.assign(p, { x, y });
      return drawNow.current();
    }
    if (p.frame) return;
    p.last = performance.now();
    field.current?.toggleAttribute("data-moving", true);
    const step = (now: number) => {
      const part = 1 - Math.exp(-Math.min(0.05, Math.max(0, (now - p.last) / 1000)) / p.follow);
      p.last = now;
      p.x += (p.toX - p.x) * part;
      p.y += (p.toY - p.y) * part;
      const there = Math.hypot(p.toX - p.x, p.toY - p.y);
      if (there < 0.0008) Object.assign(p, { x: p.toX, y: p.toY });
      drawNow.current();
      // Close enough to point at something again.
      if (there < 0.02 && !grab.current?.moved) field.current?.toggleAttribute("data-moving", false);
      p.frame = there < 0.0008 && !grab.current?.moved ? 0 : requestAnimationFrame(step);
    };
    p.frame = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const node = field.current;
    if (!node) return;
    const state = place.current;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setView({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(node);
    // React listens passively, and then the page would scroll along.
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const unit = (event.deltaMode === 1 ? 32 : 1) / squareSize(node.clientWidth);
      setExplored(true);
      setHot(null);
      go(state.toX + event.deltaX * unit, state.toY + event.deltaY * unit, FOLLOW.wheel);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      node.removeEventListener("wheel", wheel);
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    };
  }, [go]);

  function show(square: Square | null) {
    if (!square) return;
    setOpen(square);
    onOpen?.(items[indexAt(square.column, square.row, count)]!.id);
  }

  const squareOf = (target: EventTarget) => {
    const [column, row] = (target as Element).closest<HTMLElement>("[data-cell]")?.dataset.cell?.split(":").map(Number) ?? [];
    return column === undefined || row === undefined ? null : { column, row };
  };

  function pointerDown(event: React.PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    const p = place.current;
    dragged.current = false;
    grab.current = { id: event.pointerId, x: event.clientX, y: event.clientY, fromX: p.x, fromY: p.y, moved: false, trail: [] };
    // Catches a field that still glides.
    if (p.frame) go(p.x, p.y, FOLLOW.hand);
    // A finger cannot point, so the square answers to the touch.
    setHot(event.pointerType === "mouse" ? null : squareOf(event.target));
  }

  function pointerMove(event: React.PointerEvent) {
    const g = grab.current;
    if (!g || g.id !== event.pointerId) return;
    const [dx, dy] = [event.clientX - g.x, event.clientY - g.y];
    if (!g.moved) {
      if (Math.hypot(dx, dy) < SLIP) return;
      g.moved = dragged.current = true;
      field.current?.setPointerCapture(g.id);
      setHot(null);
      setExplored(true);
    }
    g.trail = [...g.trail.filter(({ at }) => event.timeStamp - at < 90), { x: event.clientX, y: event.clientY, at: event.timeStamp }];
    go(g.fromX - dx / side, g.fromY - dy / side, FOLLOW.hand);
  }

  function pointerEnd(event: React.PointerEvent) {
    const g = grab.current;
    if (!g || g.id !== event.pointerId) return;
    grab.current = null;
    if (!g.moved) return;
    const first = g.trail.find(({ at }) => event.timeStamp - at < 90);
    const last = g.trail.at(-1);
    const seconds = first && last ? (last.at - first.at) / 1000 : 0;
    const p = place.current;
    const speed = (from = 0, to = 0) => (seconds > 0.01 ? Math.max(-9, Math.min(9, (to - from) / seconds / side)) : 0);
    go(p.toX - speed(first?.x, last?.x) * THROW, p.toY - speed(first?.y, last?.y) * THROW, FOLLOW.thrown);
  }

  function steer(to: Square) {
    steered.current = to;
    setHot(to);
    setExplored(true);
    go(to.column + 0.5, to.row + 0.5, FOLLOW.steered);
  }

  function keyDown(event: React.KeyboardEvent) {
    const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
    if (!by) return;
    event.preventDefault();
    const to = { column: steered.current.column + by[0]!, row: steered.current.row + by[1]! };
    const index = indexAt(to.column, to.row, count);
    steer(to);
    setCurrent(index);
    names.current[index]?.focus({ preventScroll: true });
  }

  function focus(index: number) {
    setCurrent(index);
    // The arrow keys have already chosen their square.
    if (hot && indexAt(hot.column, hot.row, count) === index) return;
    steer(nearest(index, count, place.current));
  }

  const accents = useMemo(() => items.map((item, i) => accentBehind(season, item.color, i)), [items, season]);
  const waves = useMemo(() => accents.map((accent) => waveGradient(season, accent)), [accents, season]);
  const squares = view.width === 0 ? [] : Array.from({ length: Math.ceil(view.height / side) + 3 }, (_, r) => Array.from({ length: Math.ceil(view.width / side) + 3 }, (_, c) => ({ column: corner.column + c - 1, row: corner.row + r - 1 }))).flat();
  const openKey = open && keyOf(open);
  const openIndex = open && indexAt(open.column, open.row, count);
  const opened = openIndex === null ? undefined : items[openIndex];

  const source = useCallback(() => {
    const cell = field.current?.querySelector(`[data-cell="${openKey}"]`);
    const picture = cell?.querySelector("[data-picture]");
    return cell && picture ? { cell: cell.getBoundingClientRect(), picture: picture.getBoundingClientRect() } : null;
  }, [openKey]);

  return (
    <section aria-label={label} className={cn("relative flex flex-col", className)}>
      <ul className="sr-only" onKeyDown={keyDown}>
        {items.map((item, i) => (
          <li key={item.id}>
            <button
              ref={(node) => { names.current[i] = node; }}
              type="button"
              tabIndex={i === current ? 0 : -1}
              onFocus={() => focus(i)}
              onBlur={() => setHot(null)}
              onClick={() => show(hot ?? nearest(i, count, place.current))}
            >
              {item.name}{notes.get(item.id)?.line && `. ${notes.get(item.id)!.line}`}
            </button>
          </li>
        ))}
      </ul>

      <div
        ref={field}
        aria-hidden="true"
        data-grid
        className="relative min-h-0 flex-1 cursor-grab touch-none select-none overflow-clip border-t border-foreground/16 active:cursor-grabbing"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerEnd}
        onPointerCancel={(event) => { setHot(null); pointerEnd(event); }}
        onClick={(event) => { if (!dragged.current) show(squareOf(event.target)); }}
      >
        <div ref={layer} className="absolute left-0 top-0 will-change-transform">
          {squares.map(({ column, row }) => {
            const key = keyOf({ column, row });
            const index = indexAt(column, row, count);
            const item = items[index]!;
            return <Cell key={key} name={key} item={item} note={notes.get(item.id)} accent={accents[index]!} wave={waves[index]!} left={column * side} top={row * side} side={side} hot={hot !== null && keyOf(hot) === key && key !== openKey} lifted={key === openKey} />;
          })}
        </div>
        <p className={cn("pointer-events-none absolute bottom-6 left-1/2 w-max -translate-x-1/2 rounded-full bg-foreground px-4 py-2 text-caption text-background transition-opacity duration-(--motion-slow)", explored && "opacity-0")}>Drag to look around</p>
      </div>

      {open && opened && openIndex !== null && (
        <PieceDetail
          key={openKey}
          item={opened}
          place={`${openIndex + 1} / ${count}`}
          ground={season}
          accent={accents[openIndex]!}
          note={notes.get(opened.id)}
          source={source}
          actions={actions}
          beside={beside?.(opened)}
          onClosed={() => { setOpen(null); setHot(null); onOpen?.(null); }}
        />
      )}
    </section>
  );
}

const Cell = memo(function Cell({ name, item, note, accent, wave, left, top, side, hot, lifted }: { name: string; item: Item; note?: Note; accent: string; wave: string; left: number; top: number; side: number; hot: boolean; lifted: boolean }) {
  const text = needsLightText(accent) ? "var(--paper)" : "var(--ink)";
  return (
    <div
      data-cell={name}
      data-hot={hot || undefined}
      className="kombi-cell absolute cursor-pointer overflow-clip"
      style={{ left, top, width: side, height: side, "--cell-wave": wave, "--cell-text": text, "--cell-quiet": `color-mix(in oklab, ${text} 86%, ${accent})` } as React.CSSProperties}
    >
      <span className="kombi-cell-wave" />
      <span className="kombi-cell-picture absolute inset-0">
        <span data-picture className={cn("absolute left-1/2 block -translate-x-1/2 -translate-y-1/2", note?.line ? "top-[42%]" : "top-[45%]", stands(item.type) ? "w-[66%]" : note?.line ? "w-[45%]" : "w-[49%]", lifted && "invisible")}><PiecePicture item={item} centered /></span>
      </span>
      <span className="kombi-cell-text absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-caption">
        <span className="min-w-0">
          <span className="block truncate font-medium">{item.name}</span>
          {note?.line && <span className="block kombi-cell-quiet truncate">{note.line}</span>}
        </span>
        <span className="kombi-cell-quiet shrink-0 tabular-nums">{note?.corner}</span>
      </span>
    </div>
  );
});
