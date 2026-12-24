"use client";

/* eslint-disable @next/next/no-img-element -- photos are local object URLs */

import * as React from "react";
import { SHELF_VIEW, ShelfArt, type ShelfKind } from "@/components/illustrations/shelf-art";
import { Plank } from "@/components/illustrations/plank";
import { DEFAULT_LABELS, GarmentDetail, type RailGarment } from "@/components/ui/product-rail-gallery";
import { cn } from "@/lib/utils";

export type ShelfGarment = RailGarment<ShelfKind>;

const MIN_SLOT = 150;
const MAX_SLOT = 230;
const MAX_PER_SHELF = 6;

/** Pieces that do not belong on a hanger. Light, shadow, selection and detail view follow the rail. */
export function ShelfGallery({ items, caption, label, renderDetailAction }: {
  items: ShelfGarment[];
  /** Shown under the shelf while nothing is selected. */
  caption?: string;
  label: string;
  renderDetailAction?: (item: ShelfGarment) => React.ReactNode;
}) {
  const uid = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const slots = React.useRef<(HTMLButtonElement | null)[]>([]);
  const touch = React.useRef(false);
  const [perShelf, setPerShelf] = React.useState(0);
  const [active, setActive] = React.useState<number | null>(null);
  const [focusIndex, setFocusIndex] = React.useState(0);
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);
  const [lifted, setLifted] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);

  React.useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setPerShelf(Math.min(MAX_PER_SHELF, Math.max(1, Math.floor(entry.contentRect.width / MIN_SLOT))));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  // Stable while a piece is open, see GarmentDetail.
  const source = React.useCallback(() => (openIndex === null ? null : (slots.current[openIndex]?.getBoundingClientRect() ?? null)), [openIndex]);
  const close = React.useCallback(() => {
    setOpenIndex(null);
    if (openIndex !== null) requestAnimationFrame(() => slots.current[openIndex]?.focus({ preventScroll: true }));
  }, [openIndex]);

  function onKeyDown(event: React.KeyboardEvent) {
    const from = active ?? focusIndex;
    const moves: Record<string, number> = { ArrowRight: from + 1, ArrowLeft: from - 1, ArrowDown: from + perShelf, ArrowUp: from - perShelf, Home: 0, End: items.length - 1 };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (next >= 0 && next < items.length) slots.current[next]?.focus();
  }

  const shelves = perShelf === 0 ? [] : Array.from({ length: Math.ceil(items.length / perShelf) }, (_, row) => items.slice(row * perShelf, (row + 1) * perShelf));
  const current = active === null ? undefined : items[active];
  const opened = openIndex === null ? undefined : items[openIndex];

  return (
    <section aria-label={label} className="relative isolate w-full">
      <div ref={root} role="group" aria-label={label} className="mx-auto w-full max-w-6xl px-3" onKeyDown={onKeyDown} onPointerLeave={(event) => { if (event.pointerType === "mouse") setActive(null); }}>
        {shelves.map((row, r) => (
          <div key={row[0]?.id} className="relative mb-9 last:mb-0">
            <div className="flex justify-center">
              {row.map((item, c) => {
                const i = r * perShelf + c;
                const selected = active === i;
                return (
                  <button
                    key={item.id}
                    ref={(node) => { slots.current[i] = node; }}
                    type="button"
                    tabIndex={i === (active ?? focusIndex) ? 0 : -1}
                    aria-label={item.name}
                    className="relative z-10 aspect-[200/230] min-w-0 flex-1 rounded-lg outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    style={{ maxWidth: MAX_SLOT, visibility: lifted && openIndex === i ? "hidden" : undefined }}
                    onPointerDown={(event) => { touch.current = event.pointerType !== "mouse" && active !== i; }}
                    onPointerEnter={(event) => { if (event.pointerType === "mouse") setActive(i); }}
                    onFocus={() => { setFocusIndex(i); setActive(i); }}
                    onClick={(event) => {
                      // Like on the rail, the first tap selects and the second one opens.
                      const selectOnly = touch.current && event.detail !== 0;
                      touch.current = false;
                      setActive(i);
                      if (!selectOnly) setOpenIndex(i);
                    }}
                  >
                    <span aria-hidden="true" className={cn("absolute inset-x-[12%] bottom-[-1%] h-[7%] rounded-[50%] bg-black blur-[6px] transition-opacity duration-(--motion-base) motion-reduce:transition-none", selected ? "opacity-20" : "opacity-35")} />
                    <span className={cn("absolute inset-[4%] bottom-0 origin-bottom drop-shadow-[5px_9px_7px_rgb(0_0_0/0.16)] transition-transform duration-(--motion-base) ease-kombi motion-reduce:transition-none", selected && "-translate-y-[5%] scale-[1.03]")}>
                      <ShelfFace item={item} face="front" />
                    </span>
                  </button>
                );
              })}
            </div>
            <Plank />
          </div>
        ))}
      </div>

      <div aria-live="polite" className="min-h-[3.25rem] px-6 pt-8 text-center">
        <p key={current?.id ?? "caption"} className="animate-in fade-in text-body font-medium [animation-duration:300ms] motion-reduce:animate-none">{current ? current.name : caption}</p>
        {current?.description && <p key={`${current.id}-d`} className="mx-auto mt-1 max-w-[42ch] text-caption text-muted-foreground">{current.description}</p>}
      </div>

      {opened && openIndex !== null && (
        <GarmentDetail
          uid={uid}
          item={opened}
          index={openIndex}
          total={items.length}
          labels={DEFAULT_LABELS}
          reduced={reduced}
          mount="shelf"
          source={source}
          onLift={setLifted}
          onClose={close}
          action={renderDetailAction?.(opened)}
          renderFace={(face) => <ShelfFace item={opened} face={face} />}
        />
      )}
    </section>
  );
}

export function ShelfFace({ item, face }: { item: ShelfGarment; face: "front" | "back" }) {
  if (!item.image) {
    return <ShelfArt kind={item.kind ?? "sneakers"} color={item.color ?? "var(--color-muted-foreground)"} pattern={item.pattern} patternColor={item.patternColor} face={face} />;
  }
  // Photos use the full portrait canvas; the shelf shows its lower part.
  return (
    <span className="absolute inset-0 overflow-clip">
      <img src={(face === "back" ? item.backImage : undefined) ?? item.image} alt="" draggable={false} className="pointer-events-none absolute inset-x-0 bottom-0 w-full select-none" style={{ aspectRatio: `${SHELF_VIEW.width} / 310` }} />
    </span>
  );
}
