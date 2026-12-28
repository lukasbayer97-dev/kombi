"use client";

import { useEffect, useRef } from "react";
import { WaveText } from "@/components/ui/wave-text";
import { SEASONS } from "@/lib/data/types";
import { toOklch } from "@/lib/oklab";
import { SKIES } from "@/lib/skies";

/** A year in one wave: spring leads, so it stands last, at the outer edge. Without the tones that would vanish on paper. */
const YEAR = SEASONS.flatMap((season) => SKIES[season].colors.map(({ hex }) => hex)).filter((hex) => toOklch(hex).lightness < 0.88).reverse();
/** The same skies, thinned with a lot of water. */
const PALE = "linear-gradient(in oklab 100deg, #d3cdf8, #c9e0fc 30%, #fdf0c9 58%, #fdd3df 82%, #f9d9c4)";
const WAVE_SECONDS = 3.6;
/** The pale word stands alone for a moment before the colors come. */
const DELAY = 400;
/** When the last color has left the word, and a breath more. */
const HOLD = DELAY + 2150 + 350;
const KEY = "kombi-opened";

/**
 * Runs before the first paint, so the splash never flashes. It shows once per
 * visit, and not at all when less motion is wanted.
 */
const DECIDE = `try{if(!sessionStorage.getItem("${KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.splash="on";sessionStorage.setItem("${KEY}","1")}catch{}`;

/** The name of the app, washed by the four skies. It rests in their palest tones and fades. */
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
      running = [
        name.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: "ease-in-out", fill: "forwards" }),
        paper.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, delay: 450, easing: "ease-in-out", fill: "forwards" }),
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
        <span ref={word} className="relative block whitespace-nowrap text-splash font-medium">
          <span className="absolute left-0 top-0 inline-block bg-clip-text text-transparent" style={{ backgroundImage: PALE }}>Kombi</span>
          <WaveText base="transparent" className="relative" colors={YEAR} bands={YEAR.length} bandWidth={4.5} duration={WAVE_SECONDS} delay={DELAY}>Kombi</WaveText>
        </span>
      </div>
    </>
  );
}
