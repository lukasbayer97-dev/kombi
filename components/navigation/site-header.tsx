"use client";

import { usePathname } from "next/navigation";
import { pageOf, parseSeason, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { NavLink } from "./nav-link";

const LINKS = [{ href: routes.home, label: "Seasons" }, { href: routes.outfits, label: "Outfits" }, { href: routes.manage, label: "My closet" }];

export function SiteHeader() {
  const pathname = pageOf(usePathname());
  /** The pages of a season belong to "Seasons". */
  const section = parseSeason(pathname.split("/")[1] ?? "") ? routes.home : pathname;
  return (
    <header className="flex items-center justify-between px-gutter py-3 text-body">
      <NavLink href={routes.home} aria-label="Kombi, choose a season" className="inline-flex min-h-touch items-center text-title font-medium">Kombi</NavLink>
      <nav aria-label="Main" className="flex gap-3.5 text-caption min-[375px]:gap-5 min-[375px]:text-body md:gap-8">
        {LINKS.map(({ href, label }) => {
          const current = section === href;
          return (
            <NavLink key={href} href={href} aria-current={current ? (pathname === href ? "page" : "true") : undefined} className={cn("relative inline-flex min-h-touch items-center transition-colors duration-(--motion-fast) hover:text-foreground", current ? "text-foreground" : "text-muted-foreground")}>
              {label}
              <span aria-hidden="true" className={cn("absolute inset-x-0 bottom-2 h-px origin-left bg-current transition-transform duration-(--motion-base) ease-kombi motion-reduce:transition-none", current ? "scale-x-100" : "scale-x-0")} />
            </NavLink>
          );
        })}
      </nav>
    </header>
  );
}
