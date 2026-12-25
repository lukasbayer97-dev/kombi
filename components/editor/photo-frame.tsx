"use client";

/* eslint-disable @next/next/no-img-element -- photos are local object URLs */

import { useRef } from "react";
import { Plank } from "@/components/illustrations/plank";
import { HungFrame, type GarmentKind } from "@/components/ui/product-rail-gallery";
import type { ItemType, Subtype } from "@/lib/data/types";
import { SHELF_VIEW } from "@/components/illustrations/shelf-art";
import { CANVAS } from "@/lib/photo/frame";
import type { Box } from "@/lib/photo/mask";
import { hangs, ILLUSTRATIONS } from "@/lib/rail/to-rail-garment";

const percent = (value: number, of: number) => `${(value / of) * 100}%`;

/** A photo on its hanger or shelf, as it will look in the closet. Drag it or use the arrow keys to move it. */
export function PhotoFrame({ type, subtype, url, box, name, onMove }: {
  type: ItemType;
  subtype: Subtype;
  url: string;
  box: Box;
  name: string;
  /** Distance in canvas units. */
  onMove: (x: number, y: number) => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);

  function drag(event: React.PointerEvent) {
    const width = area.current?.clientWidth;
    if (!last.current || !width) return;
    const unit = CANVAS.width / width;
    onMove((event.clientX - last.current.x) * unit, (event.clientY - last.current.y) * unit);
    last.current = { x: event.clientX, y: event.clientY };
  }

  function nudge(event: React.KeyboardEvent) {
    const step = event.shiftKey ? 5 : 1;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    onMove(...move);
  }

  const photo = (
    <div ref={area} className="relative mx-auto h-full overflow-clip" style={{ aspectRatio: `${CANVAS.width} / ${CANVAS.height}` }}>
      <img src={url} alt={name} draggable={false} className="pointer-events-none absolute max-w-none select-none" style={{ left: percent(box.x, CANVAS.width), top: percent(box.y, CANVAS.height), width: percent(box.width, CANVAS.width), height: percent(box.height, CANVAS.height) }} />
    </div>
  );

  return (
    <div
      role="application"
      tabIndex={0}
      aria-label="Position of the piece. Move it with the arrow keys."
      style={{ aspectRatio: `${CANVAS.width} / ${hangs(type) ? CANVAS.height : SHELF_VIEW.height}` }}
      className="relative mx-auto w-full max-w-72 cursor-grab touch-none select-none active:cursor-grabbing"
      onKeyDown={nudge}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        last.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={drag}
      onPointerUp={() => { last.current = null; }}
      onPointerCancel={() => { last.current = null; }}
    >
      {hangs(type) ? (
        <HungFrame kind={ILLUSTRATIONS[subtype] as GarmentKind}>{photo}</HungFrame>
      ) : (
        <>
          {/* The shelf shows the lower part of the canvas. */}
          <div className="absolute inset-x-0 bottom-0" style={{ aspectRatio: `${CANVAS.width} / ${CANVAS.height}` }}>{photo}</div>
          <div className="absolute inset-x-[-6%]" style={{ top: percent(SHELF_VIEW.ground - SHELF_VIEW.top, SHELF_VIEW.height) }}><Plank /></div>
        </>
      )}
    </div>
  );
}
