"use client";

import { usePathname } from "next/navigation";
import { pageOf, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { NavLink } from "./nav-link";

const LINKS = [{ href: routes.outfits, label: "Outfits" }, { href: routes.manage, label: "My closet" }];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="flex items-center justify-between px-gutter py-3 text-body">
      <NavLink href={routes.home} aria-label="Kombi, choose a season" className="inline-flex min-h-touch items-center text-title font-medium"><span data-wordmark>Kombi</span></NavLink>
      <nav aria-label="Main" className="flex gap-6 md:gap-8">
        {LINKS.map(({ href, label }) => {
          const current = pageOf(pathname) === href;
          return (
            <NavLink key={href} href={href} aria-current={current ? "page" : undefined} className={cn("inline-flex min-h-touch items-center transition-colors duration-(--motion-fast) hover:text-foreground", current ? "text-foreground" : "text-muted-foreground")}>
              {label}
            </NavLink>
          );
        })}
      </nav>
    </header>
  );
}
