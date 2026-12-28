import { NavLink } from "@/components/navigation/nav-link";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "./icons";

/**
 * primary: the one step that leads on, at most once per view.
 * secondary: other useful steps next to it.
 * quiet: rare steps and steps that take something away.
 * Links inside text and lists stay underlined, see TextLink.
 */
type Look = { variant?: "primary" | "secondary" | "quiet"; icon?: IconName; /** For the row of the page title. */ compact?: boolean };

const VARIANTS = {
  primary: "bg-primary text-primary-foreground hover:opacity-85",
  secondary: "border border-foreground/25 hover:border-foreground",
  quiet: "text-muted-foreground hover:text-foreground",
};

const look = ({ variant = "primary", compact }: Look) => cn(
  "inline-flex min-h-touch items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[opacity,border-color,color,scale] duration-(--motion-fast) active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 motion-reduce:transition-none",
  compact ? "px-3.5 text-caption sm:px-5 sm:text-body" : "px-5 text-body",
  variant === "quiet" && "px-3",
  VARIANTS[variant],
);

export function Button({ variant, icon, compact, className, children, ...props }: React.ComponentProps<"button"> & Look) {
  return <button type="button" {...props} className={cn(look({ variant, compact }), className)}>{icon && <Icon name={icon} />}{children}</button>;
}

export function ButtonLink({ variant, icon, compact, className, children, ...props }: Omit<React.ComponentProps<typeof NavLink>, "children"> & Look & { children: React.ReactNode }) {
  return <NavLink {...props} className={cn(look({ variant, compact }), className)}>{icon && <Icon name={icon} />}{children}</NavLink>;
}
