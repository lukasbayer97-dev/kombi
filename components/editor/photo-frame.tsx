"use client";

/* eslint-disable @next/next/no-img-element -- photos are local object URLs */

import { useRef } from "react";
import { CANVAS } from "@/lib/photo/frame";
import type { Box } from "@/lib/photo/mask";

const percent = (value: number, of: number) => `${(value / of) * 100}%`;

/** A photo on its canvas, as it will look in the closet. Drag it or use the arrow keys to move it. */
export function PhotoFrame({ url, box, name, onMove }: {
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

  return (
    <div
      role="application"
      tabIndex={0}
      aria-label="Position of the piece. Move it with the arrow keys."
      style={{ aspectRatio: `${CANVAS.width} / ${CANVAS.height}` }}
      className="relative mx-auto w-full max-w-72 cursor-grab touch-none select-none overflow-clip rounded-lg border border-dashed active:cursor-grabbing"
      onKeyDown={nudge}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        last.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={drag}
      onPointerUp={() => { last.current = null; }}
      onPointerCancel={() => { last.current = null; }}
      ref={area}
    >
      <img src={url} alt={name} draggable={false} className="pointer-events-none absolute max-w-none select-none" style={{ left: percent(box.x, CANVAS.width), top: percent(box.y, CANVAS.height), width: percent(box.width, CANVAS.width), height: percent(box.height, CANVAS.height) }} />
    </div>
  );
}
