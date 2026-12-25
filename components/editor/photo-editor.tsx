"use client";

import { useId, useRef, useState } from "react";
import { textActionClass } from "@/components/closet/screens";
import { PiecePicture } from "@/components/outfit/piece-picture";
import { SkySpot } from "@/components/sky/sky-spot";
import type { Item, ItemType, Season, Subtype } from "@/lib/data/types";
import { CUTOUT_DOWNLOAD_MB } from "@/lib/photo/cutout";
import { cn } from "@/lib/utils";
import { PhotoFrame } from "./photo-frame";
import { pictureOf, VIEWS, type PhotoState, type usePhotos, type View } from "./use-photos";

const VIEW_NAMES: Record<View, string> = { front: "Front", back: "Back", side: "Side" };

export function PhotoEditor({ control, type, subtype, season, sample, error }: {
  control: ReturnType<typeof usePhotos>;
  type: ItemType;
  subtype: Subtype;
  /** Whose sky to show while a photo is prepared. */
  season: Season;
  /** A piece without photos shows its drawing. */
  sample?: Item;
  error?: string;
}) {
  const { photos, scale } = control;
  const [view, setView] = useState<View>("front");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const sizeId = useId();
  const photo = photos[view];

  function take(files: FileList | null | undefined) {
    const file = files?.[0];
    if (file) void control.add(view, file);
  }

  return (
    <section
      aria-label="Photos"
      onDragOver={(event) => { event.preventDefault(); setOver(true); }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }}
      onDrop={(event) => { event.preventDefault(); setOver(false); take(event.dataTransfer.files); }}
    >
      <div role="group" aria-label="Side to show" className="flex justify-center gap-6">
        {VIEWS.map((name) => (
          <button key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)} className={cn("relative min-h-touch text-body transition-colors duration-(--motion-fast) hover:text-foreground", view === name ? "text-foreground" : "text-muted-foreground")}>
            {VIEW_NAMES[name]}
            <span aria-hidden="true" className={cn("absolute inset-x-0 bottom-2 h-px origin-left bg-foreground transition-transform duration-(--motion-base) motion-reduce:transition-none", view === name ? "scale-x-100" : "scale-x-0")} />
          </button>
        ))}
      </div>

      <input ref={input} type="file" accept="image/*" tabIndex={-1} aria-hidden="true" className="sr-only" onChange={(event) => { take(event.target.files); event.target.value = ""; }} />

      <div className={cn("mt-2 rounded-lg py-3 transition-colors duration-(--motion-fast)", over && "bg-muted")}>
        {photo.status === "ready" ? (
          <PhotoFrame
            type={type}
            subtype={subtype}
            url={pictureOf(photo).url}
            box={control.boxOf(photo)}
            name={VIEW_NAMES[view]}
            onMove={(x, y) => control.change(view, (state) => ({ ...state, offset: { x: state.offset.x + x, y: state.offset.y + y } }))}
          />
        ) : (
          <div className="relative mx-auto aspect-[200/310] w-full max-w-72">
            {photo.status === "working" ? <Working photo={photo} season={season} /> : (
              <button type="button" onClick={() => input.current?.click()} className="group absolute inset-0 grid place-items-center rounded-lg border border-dashed border-input p-6 text-center transition-colors duration-(--motion-fast) hover:border-foreground">
                {sample && view === "front" && <span className="absolute inset-x-[20%] top-[8%]"><PiecePicture item={sample} /></span>}
                <span className={cn("relative", sample && view === "front" && "self-end")}>
                  <span className="text-body underline decoration-border underline-offset-[6px] group-hover:decoration-foreground">{view === "front" ? "Add a photo" : `Add the ${view}`}</span>
                  <span className="mt-2 block text-caption text-muted-foreground">{over ? "Drop it here" : view === "front" ? "Use a plain background in a clearly different color" : "Optional"}</span>
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {photo.status === "empty" && (photo.error || (view === "front" && error)) && <p role="alert" className="mt-2 text-center text-caption">{photo.error ?? error}</p>}

      {photo.status === "ready" && (
        <div className="mx-auto max-w-72">
          {photo.note && <p role="status" className="text-caption">{photo.note}</p>}
          <label htmlFor={sizeId} className="flex min-h-touch items-center gap-4 text-caption text-muted-foreground">
            Size
            <input id={sizeId} type="range" min={0.5} max={1.5} step={0.01} value={scale} onChange={(event) => control.setScale(Number(event.target.value))} className="kombi-range w-full" />
          </label>
          <p className="text-caption text-muted-foreground">Drag the piece until it sits right.</p>
          <div className="flex flex-wrap gap-x-6">
            <button type="button" className={textActionClass} onClick={() => input.current?.click()}>Replace</button>
            {view !== "front" && <button type="button" className={textActionClass} onClick={() => control.remove(view)}>Remove</button>}
            {photo.original && photo.original !== photo.picture && (
              <button type="button" className={cn(textActionClass, "text-muted-foreground")} onClick={() => control.change(view, (state) => ({ ...state, useOriginal: !state.useOriginal }))}>
                {photo.useOriginal ? "Remove background" : "Keep background"}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** The wait is a sunrise: the colors rise while the tool loads. */
function Working({ photo, season }: { photo: Extract<PhotoState, { status: "working" }>; season: Season }) {
  const loading = photo.step === "load" && photo.progress > 0;
  return (
    <div role="status" className="absolute inset-0 grid place-content-center p-6 text-center">
      <SkySpot season={season} hour={photo.step === "open" ? -1 : loading ? photo.progress - 1 : 1} strength={0.45} soft={48} className="absolute -inset-6 -z-10" />
      <p className="text-body">{photo.step === "open" ? "Opening the photo…" : loading ? "Getting ready…" : "Removing the background…"}</p>
      <div aria-hidden="true" className="mx-auto mt-4 h-px w-32 overflow-hidden bg-foreground/20">
        <div className={cn("h-full origin-left bg-foreground transition-transform duration-(--motion-base)", !loading && "animate-pulse motion-reduce:animate-none")} style={{ transform: `scaleX(${loading ? photo.progress : 1})` }} />
      </div>
      <p className="mt-4 text-caption">{loading ? `Loads about ${CUTOUT_DOWNLOAD_MB} MB, only the first time` : "Your photo stays on this device"}</p>
    </div>
  );
}
