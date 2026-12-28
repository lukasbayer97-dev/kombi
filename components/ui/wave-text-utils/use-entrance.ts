"use client";

import { useCallback, useRef, useState } from "react";

export type EntranceTrigger = "load" | "in-view";
/** armed: waits at the start. playing: runs. static: at rest, ready to start over. */
export type EntrancePhase = "armed" | "playing" | "static";

/** Decides when an entrance animation runs. Returns a ref for the element, its phase and whether it is on screen. */
export function useEntrance<T extends Element>({ trigger, once, play }: { trigger: EntranceTrigger; once: boolean; play?: boolean }): [(node: T | null) => void, EntrancePhase, boolean] {
  const [inView, setInView] = useState(trigger === "load");
  const [seen, setSeen] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);

  const observe = useCallback((node: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!node) return;
    observer.current = new IntersectionObserver(([entry]) => {
      setInView(entry!.isIntersecting);
      if (entry!.isIntersecting) setSeen(true);
    });
    observer.current.observe(node);
  }, []);

  let phase: EntrancePhase = "playing";
  if (play !== undefined) phase = play ? "playing" : "armed";
  else if (trigger === "in-view" && !inView && !(once && seen)) phase = seen ? "static" : "armed";
  return [observe, phase, inView];
}
