"use client";

import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { DURATION, EASE } from "@/lib/motion";
import { depthOf, pageOf } from "@/lib/routes";

const NavigateContext = createContext<(href: string) => void>(() => {});

/** Fades the current page out, then navigates. */
export const useNavigate = () => useContext(NavigateContext);

/**
 * Going deeper feels like a step towards the closet: the old page grows past
 * you and the next one arrives. Going back reverses it.
 */
export function PageTransition({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  const pathname = pageOf(usePathname());
  const router = useRouter();
  const reduced = useReducedMotion();
  const [pending, startTransition] = useTransition();
  const [page, setPage] = useState({ pathname, step: 0, first: true });
  const [target, setTarget] = useState<string | null>(null);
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
    timer.current = setTimeout(go, DURATION.fast * 1000);
  }, [reduced, router, startTransition, setTarget]);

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

  const leavingStep = target === null ? 0 : Math.sign(depthOf(target) - depthOf(pathname));

  return (
    <NavigateContext value={navigate}>
      <MotionConfig reducedMotion="user">
        {header}
        <main ref={main} className="flex flex-1 flex-col overflow-x-clip">
          <motion.div
            key={pathname}
            className="flex flex-1 origin-[50%_40svh] flex-col"
            initial={page.first ? false : { opacity: 0, scale: 1 - page.step * 0.03 }}
            animate={leaving ? { opacity: 0, scale: 1 + leavingStep * 0.03 } : { opacity: 1, scale: 1 }}
            transition={leaving ? { duration: DURATION.fast, ease: "easeIn" } : { duration: DURATION.slow, ease: EASE }}
          >
            {children}
          </motion.div>
        </main>
      </MotionConfig>
    </NavigateContext>
  );
}
