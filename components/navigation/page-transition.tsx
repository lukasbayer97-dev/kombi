"use client";

import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { DURATION, EASE, EASE_AWAY } from "@/lib/motion";
import { depthOf, frameOf, pageOf } from "@/lib/routes";

const NavigateContext = createContext<(href: string) => void>(() => {});

/** Fades the current page out, then navigates. */
export const useNavigate = () => useContext(NavigateContext);

/**
 * The old page fades, then the next one rises softly into place, or settles
 * down from above when going back. The sky moves on its own, see sky.tsx.
 */
export function PageTransition({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  const pathname = pageOf(usePathname());
  const router = useRouter();
  const reduced = useReducedMotion();
  const [pending, startTransition] = useTransition();
  const [page, setPage] = useState({ pathname, step: 0, first: true });
  const [target, setTarget] = useState<string | null>(null);
  /** Between two closet pages only the [data-swap] part changes. */
  const [within, setWithin] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const main = useRef<HTMLElement>(null);
  const shown = useRef(pathname);

  if (page.pathname !== pathname) {
    setPage({ pathname, step: Math.sign(depthOf(pathname) - depthOf(page.pathname)), first: false });
    setTarget(null);
  }

  const navigate = useCallback((href: string) => {
    clearTimeout(timer.current);
    const go = () => {
      startTransition(() => router.push(href));
      setTarget(null);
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

  // Lets an open detail view, which lives outside the page, fade out as well.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-leaving", leaving);
  }, [leaving]);


  return (
    <NavigateContext value={navigate}>
      <MotionConfig reducedMotion="user">
        {header}
        <main ref={main} className="flex flex-1 flex-col overflow-x-clip">
          <motion.div
            key={frameOf(pathname)}
            className="flex flex-1 flex-col"
            initial={page.first ? false : { opacity: 0, y: page.step * 14 }}
            animate={{ opacity: leaving && !within ? 0 : 1, y: 0 }}
            transition={leaving ? { duration: DURATION.fast, ease: EASE_AWAY } : { duration: DURATION.slow, ease: EASE }}
          >
            {children}
          </motion.div>
        </main>
      </MotionConfig>
    </NavigateContext>
  );
}
