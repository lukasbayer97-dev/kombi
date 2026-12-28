"use client";

import { useEffect, useRef } from "react";
import { WaveText } from "@/components/ui/wave-text";
import { SEASONS } from "@/lib/data/types";
import { toOklch } from "@/lib/oklab";
import { SKIES } from "@/lib/skies";

/** A year in one wave: spring leads, so it stands last, at the outer edge. Without the tones that would vanish on paper. */
const YEAR = SEASONS.flatMap((season) => SKIES[season].colors.map(({ hex }) => hex)).filter((hex) => toOklch(hex).lightness < 0.88).reverse();
const WAVE_SECONDS = 3.6;
/** When the last color has left the word. */
const HOLD = 2150;
const KEY = "kombi-opened";

/**
 * Runs before the first paint, so the splash never flashes. It shows once per
 * visit, and not at all when less motion is wanted.
 */
const DECIDE = `try{if(!sessionStorage.getItem("${KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.splash="on";sessionStorage.setItem("${KEY}","1")}catch{}`;

/** The name of the app, washed by the four skies. It then takes its place in the header. */
export function Splash() {
  const cover = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const [paper, name] = [cover.current, word.current];
    if (!root.dataset.splash || !paper || !name) return;

    const controller = new AbortController();
    const { signal } = controller;
    let running: Animation[] = [];

    const leave = () => {
      if (root.dataset.splash !== "on") return;
      root.dataset.splash = "leaving";
      const from = name.getBoundingClientRect();
      const home = document.querySelector("[data-wordmark]")?.getBoundingClientRect();
      const timing = { duration: 900, easing: "cubic-bezier(0.65, 0, 0.2, 1)", fill: "forwards" } as const;
      const scale = home ? home.width / from.width : 1;
      running = [
        paper.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 550, delay: 450, easing: "ease-in-out", fill: "forwards" }),
        name.animate([
          { transform: "none", opacity: 1 },
          { opacity: 1, offset: 0.85 },
          { transform: home ? `translate(${home.left - from.left}px, ${home.top + home.height / 2 - (from.top + from.height / 2)}px) scale(${scale})` : "none", opacity: 0 },
        ], timing),
      ];
      Promise.all(running.map(({ finished }) => finished)).then(() => { delete root.dataset.splash; }, () => {});
    };

    // The wave may have started before this code arrived.
    const passed = Number(name.querySelector("[data-slot=wave-text]")?.getAnimations()[0]?.currentTime ?? 0);
    const timer = setTimeout(leave, Math.max(0, HOLD - passed));
    for (const type of ["pointerdown", "keydown", "wheel"] as const) window.addEventListener(type, leave, { signal, passive: true });
    return () => {
      controller.abort();
      clearTimeout(timer);
      running.forEach((animation) => animation.cancel());
    };
  }, []);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DECIDE }} />
      <div aria-hidden="true" className="kombi-splash fixed inset-0 z-[100] place-items-center">
        <div ref={cover} className="absolute inset-0 bg-background" />
        <span ref={word} className="relative block origin-left whitespace-nowrap text-splash font-medium">
          <WaveText colors={YEAR} bands={YEAR.length} bandWidth={4.5} duration={WAVE_SECONDS}>Kombi</WaveText>
        </span>
      </div>
    </>
  );
}
