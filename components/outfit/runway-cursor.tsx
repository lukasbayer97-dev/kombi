"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * A soft ring that trails the mouse over its parent and says what a click does. Only for a
 * real mouse; it hides the normal pointer through [data-runway-cursor].
 */
export function RunwayCursor({ dragging }: { dragging: boolean }) {
  const point = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const area = point.current?.parentElement;
    const node = point.current;
    if (!area || !node || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    area.dataset.runwayCursor = "";
    const goal = { x: 0, y: 0 };
    const at = { x: 0, y: 0 };
    let frame = 0;

    const follow = () => {
      at.x += (goal.x - at.x) * (calm ? 1 : 0.18);
      at.y += (goal.y - at.y) * (calm ? 1 : 0.18);
      node.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
      frame = Math.hypot(goal.x - at.x, goal.y - at.y) > 0.2 ? requestAnimationFrame(follow) : 0;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = area.getBoundingClientRect();
      goal.x = event.clientX - box.left;
      goal.y = event.clientY - box.top;
      if (!node.dataset.on) Object.assign(at, goal);
      node.dataset.on = "true";
      node.dataset.over = (event.target as Element).closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "drag";
      frame ||= requestAnimationFrame(follow);
    };
    const leave = () => { delete node.dataset.on; };
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      delete area.dataset.runwayCursor;
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <span ref={point} aria-hidden="true" data-dragging={dragging || undefined} className="group/cursor pointer-events-none absolute left-0 top-0 z-[1700] size-0">
      <span
        className={cn(
          "absolute -left-[42px] -top-[42px] grid size-[84px] scale-[0.3] place-items-center rounded-full border border-foreground/30 bg-background/40 text-caption opacity-0 backdrop-blur-[6px]",
          "transition-[scale,opacity,background-color,color] duration-(--motion-slow) ease-kombi motion-reduce:transition-none",
          "group-data-on/cursor:scale-100 group-data-on/cursor:opacity-100",
          "group-data-on/cursor:group-data-[over=pick]/cursor:scale-[0.2] group-data-on/cursor:group-data-[over=pick]/cursor:bg-foreground",
          "group-data-on/cursor:group-data-dragging/cursor:scale-[0.74] group-data-dragging/cursor:bg-foreground group-data-dragging/cursor:text-background",
        )}
      >
        <span className="col-start-1 row-start-1 transition-opacity duration-(--motion-fast) group-data-[over=pick]/cursor:opacity-0 group-data-[over=view]/cursor:opacity-0 group-data-dragging/cursor:opacity-100!">Drag</span>
        <span className="col-start-1 row-start-1 opacity-0 transition-opacity duration-(--motion-fast) group-data-[over=view]/cursor:opacity-100 group-data-dragging/cursor:opacity-0!">View</span>
      </span>
    </span>
  );
}
