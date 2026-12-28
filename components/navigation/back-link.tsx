import { Icon } from "@/components/ui/icons";
import { NavLink } from "./nav-link";

/** The way back, in the same place on every page below the start: above the title, named after where it leads. */
export function BackLink({ href, label, before }: { href: string; label: string; before?: () => boolean }) {
  return (
    <NavLink href={href} before={before} aria-label={`Back to ${label}`} className="group -mb-1.5 inline-flex min-h-touch items-center gap-1.5 self-start text-caption text-muted-foreground transition-colors duration-(--motion-fast) hover:text-foreground">
      <Icon name="back" className="transition-transform duration-(--motion-base) ease-kombi group-hover:-translate-x-0.5 motion-reduce:transition-none" />
      {label}
    </NavLink>
  );
}
