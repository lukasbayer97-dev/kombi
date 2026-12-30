"use client";

import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { DURATION, EASE, EASE_AWAY, WAVE } from "@/lib/motion";
import { depthOf, frameOf, groundOf, hasOwnGround, pageOf } from "@/lib/routes";
import type { Ground } from "@/lib/skies";

const NavigateContext = createContext<(href: string) => void>(() => {});

const GroundContext = createContext<(ground: Ground | undefined) => void>(() => {});

/** Colors a page whose address alone does not tell its color, see hasOwnGround. */
export function useOwnGround(ground: Ground | undefined) {
  const report = useContext(GroundContext);
  useLayoutEffect(() => report(ground), [report, ground]);
}

/** Fades the current page out, then navigates. */
export const useNavigate = () => useContext(NavigateContext);

/**
 * The old page fades, then the next one rises softly into place, or settles
 * down from above when going back. The sky moves on its own, see sky.tsx.
 * Choosing a season sends its color up as a wave, and the page waits for it.
 */
export function PageTransition({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  const pathname = pageOf(usePathname());
  const router = useRouter();
  const reduced = useReducedMotion();
  const [pending, startTransition] = useTransition();
  const [page, setPage] = useState({ pathname, step: 0, first: true, stays: false, wait: 0 });
  const [target, setTarget] = useState<string | null>(null);
  /** Between two closet pages only the [data-swap] part changes. */
  const [within, setWithin] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const main = useRef<HTMLElement>(null);
  const shown = useRef(pathname);
  /** The color the page has now. It changes when the wave gets there. */
  const [reached, setReached] = useState(groundOf(pathname));

  if (page.pathname !== pathname) {
    setPage({ pathname, step: Math.sign(depthOf(pathname) - depthOf(page.pathname)), first: false, stays: frameOf(pathname) === frameOf(page.pathname), wait: reduced || groundOf(pathname) === reached ? 0 : groundOf(pathname) ? WAVE.middle - DURATION.fast : groundOf(page.pathname) ? 0.2 : 0 });
    setTarget(null);
  }

  const navigate = useCallback((href: string) => {
    clearTimeout(timer.current);
    const go = () => {
      startTransition(() => {
        router.push(href);
        setTarget(null);
      });
    };
    const next = pageOf(new URL(href, location.href).pathname);
    if (reduced || next === pageOf(location.pathname)) return go();
    setTarget(next);
    setWithin(frameOf(next) === frameOf(location.pathname));
    timer.current = setTimeout(go, DURATION.fast * 1000);
  }, [reduced, router, startTransition, setTarget, setWithin]);

  useEffect(() => {
    // Also stops a delayed click when the browser's back button came first.
    clearTimeout(timer.current);
    if (shown.current === pathname) return;
    shown.current = pathname;
    main.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const leaving = target !== null || pending;

  // A page with a color of its own keeps the one before until it knows.
  const [own, setOwn] = useState<{ pathname: string; ground: Ground | undefined } | null>(null);
  const report = useCallback((ground: Ground | undefined) => setOwn({ pathname, ground }), [pathname]);
  const unknown = hasOwnGround(target ?? pathname) && (target !== null || own?.pathname !== pathname);
  const next = target === null && own?.pathname === pathname && hasOwnGround(pathname) ? own.ground : groundOf(target ?? pathname);
  const [wave, setWave] = useState(next);
  if (!unknown && wave !== next) setWave(next);
  useEffect(() => {
    const later = setTimeout(() => setReached(wave), reduced ? 0 : (wave ? WAVE.top : WAVE.sinkingTop) * 1000);
    return () => clearTimeout(later);
  }, [wave, reduced]);

  // Lets an open detail view, which lives outside the page, fade out as well.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-leaving", leaving);
  }, [leaving]);

  return (
    <NavigateContext value={navigate}>
      <GroundContext value={report}>
      <MotionConfig reducedMotion="user">
        <div data-wave={wave} data-ground={reached} className="contents">{header}</div>
        <main ref={main} data-ground={page.stays || hasOwnGround(pathname) ? reached : groundOf(pathname)} className="flex flex-1 flex-col overflow-x-clip">
          <motion.div
            key={frameOf(pathname)}
            className="flex flex-1 flex-col"
            initial={page.first ? false : { opacity: 0, y: page.step * 14 }}
            animate={{ opacity: leaving && !within ? 0 : 1, y: 0 }}
            transition={leaving ? { duration: DURATION.fast, ease: EASE_AWAY } : { duration: DURATION.slow, ease: EASE, delay: page.wait }}
            style={{ "--rise-wait": `${page.wait}s` } as React.CSSProperties}
          >
            {children}
          </motion.div>
        </main>
      </MotionConfig>
      </GroundContext>
    </NavigateContext>
  );
}
