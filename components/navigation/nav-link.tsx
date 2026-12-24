"use client";

import Link from "next/link";
import { useNavigate } from "./page-transition";

/** A normal link that plays the page transition first. */
export function NavLink({ href, ...props }: Omit<React.ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string }) {
  const navigate = useNavigate();
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        event.preventDefault();
        navigate(href);
      }}
    />
  );
}
