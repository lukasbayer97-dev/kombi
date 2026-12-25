"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Subtype } from "@/lib/data/types";
import { cutOut } from "@/lib/photo/cutout";
import { adjust, CANVAS, place } from "@/lib/photo/frame";
import { colorsOf, cropToPiece, openPhoto, render, type Picture } from "@/lib/photo/image";
import type { Box } from "@/lib/photo/mask";

export const VIEWS = ["front", "back", "side"] as const;
export type View = (typeof VIEWS)[number];

export type PhotoState =
  | { status: "empty"; error?: string }
  | { status: "working"; step: "open" | "load" | "cut"; progress: number }
  | {
      status: "ready";
      picture: Picture;
      /** The photo with its background, to fall back on. */
      original?: Picture;
      useOriginal: boolean;
      offset: { x: number; y: number };
      /** Set for a photo from the closet that has not been changed. */
      stored?: Blob;
      note?: string;
    };

export type Ready = Extract<PhotoState, { status: "ready" }>;

const EMPTY: PhotoState = { status: "empty" };

/** Holds the three photos of a piece while it is edited. */
export function usePhotos(initial: Partial<Record<View, Blob>>, subtype: Subtype, onColors: (colors: { main: string; second?: string }) => void) {
  const [photos, setPhotos] = useState<Record<View, PhotoState>>({ front: EMPTY, back: EMPTY, side: EMPTY });
  /** One size for all three, so the piece does not jump when it turns. */
  const [scale, setScale] = useState(1);
  const [changed, setChanged] = useState(false);
  const jobs = useRef<Record<View, number>>({ front: 0, back: 0, side: 0 });
  const urls = useRef<string[]>([]);
  const colors = useRef(onColors);
  const start = useRef(initial);

  useEffect(() => { colors.current = onColors; });

  const put = useCallback((view: View, state: PhotoState) => setPhotos((all) => ({ ...all, [view]: state })), []);
  const keep = (picture: Picture | null) => {
    if (picture) urls.current.push(picture.url);
    return picture;
  };

  useEffect(() => {
    const running = jobs.current;
    for (const view of VIEWS) {
      const stored = start.current[view];
      if (!stored) continue;
      const job = ++running[view];
      cropToPiece(stored).then((picture) => {
        if (running[view] !== job || !keep(picture)) return;
        put(view, { status: "ready", picture: picture!, useOriginal: false, offset: { x: 0, y: 0 }, stored });
      }, () => {
        if (running[view] === job) put(view, { status: "empty", error: "This photo could not be opened." });
      });
    }
    return () => {
      for (const view of VIEWS) running[view]++;
      urls.current.forEach((url) => URL.revokeObjectURL(url));
      urls.current = [];
    };
  }, [put]);

  const add = useCallback(async (view: View, file: File) => {
    const job = ++jobs.current[view];
    const current = () => jobs.current[view] === job;
    const show = (state: PhotoState) => { if (current()) put(view, state); };
    setChanged(true);
    show({ status: "working", step: "open", progress: 0 });

    let photo: Blob;
    let original: Picture | null;
    try {
      photo = await openPhoto(file);
      original = await cropToPiece(photo);
      if (!original) throw new Error("empty");
      if (!current()) return URL.revokeObjectURL(original.url);
      keep(original);
    } catch {
      return show({ status: "empty", error: "This photo could not be opened. Try a JPEG or PNG." });
    }

    let picture: Picture | null = null;
    let note = "";
    try {
      show({ status: "working", step: "load", progress: 0 });
      const cut = await cutOut(photo, (progress) => show(progress < 1 ? { status: "working", step: "load", progress } : { status: "working", step: "cut", progress: 1 }));
      picture = await cropToPiece(cut, photo);
      if (!picture) note = "No piece was found in this photo, so the background stays. A plain background in a clearly different color helps.";
    } catch (error) {
      console.error("Background removal failed", error);
      note = "The background could not be removed. Check your connection and choose the photo again, or use it as it is.";
    }
    if (!current()) return picture && URL.revokeObjectURL(picture.url);
    keep(picture);
    show({ status: "ready", picture: picture ?? original, original, useOriginal: false, offset: { x: 0, y: 0 }, note: note || undefined });
    if (view === "front" && picture) {
      const found = colorsOf(picture);
      if (found) colors.current(found);
    }
  }, [put]);

  const change = useCallback((view: View, update: (state: Ready) => Ready) => {
    setChanged(true);
    setPhotos((all) => (all[view].status === "ready" ? { ...all, [view]: update(all[view]) } : all));
  }, []);

  const remove = useCallback((view: View) => {
    jobs.current[view]++;
    setChanged(true);
    put(view, EMPTY);
  }, [put]);

  const reset = useCallback(() => {
    for (const view of VIEWS) jobs.current[view]++;
    setPhotos({ front: EMPTY, back: EMPTY, side: EMPTY });
    setScale(1);
    setChanged(false);
  }, []);

  /** Where a photo sits on the canvas. */
  const boxOf = (photo: Ready): Box => adjust(baseOf(photo, subtype), subtype, scale, photo.offset);

  async function save(view: View): Promise<Blob | undefined> {
    const photo = photos[view];
    if (photo.status !== "ready") return undefined;
    // Saving an unchanged photo again would only cost quality.
    if (photo.stored && scale === 1 && photo.offset.x === 0 && photo.offset.y === 0) return photo.stored;
    return render(pictureOf(photo), boxOf(photo));
  }

  return { photos, scale, changed, add, change, remove, reset, save, boxOf, setScale: (next: number) => { setChanged(true); setScale(next); } };
}

export const pictureOf = (photo: Ready) => (photo.useOriginal && photo.original ? photo.original : photo.picture);

function baseOf(photo: Ready, subtype: Subtype): Box {
  const { box, whole } = pictureOf(photo);
  if (!photo.stored) return place(subtype, box);
  // A stored photo is the whole canvas already, so it keeps its place.
  const unit = CANVAS.width / whole.width;
  return { x: box.x * unit, y: box.y * unit, width: box.width * unit, height: box.height * unit };
}
