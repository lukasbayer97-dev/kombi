import { cn } from "@/lib/utils";
import { NavLink } from "@/components/navigation/nav-link";

/** One decision per screen: a quiet question above very large answers. */
export function ChoiceScreen({ question, children }: { question: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col justify-center px-gutter pb-section pt-6">
      <h1 tabIndex={-1} className="text-body text-muted-foreground">{question}</h1>
      <ul className="mt-6 flex flex-col items-start gap-1">{children}</ul>
    </div>
  );
}

/** A calm full-page message with one way forward. */
export function MessageScreen({ title, text, action }: { title: string; text: string; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-1 flex-col justify-center px-gutter pb-section pt-6">
      <h1 tabIndex={-1} className="text-title font-medium">{title}</h1>
      <p className="mt-3 max-w-[44ch] text-body text-muted-foreground">{text}</p>
      {action && <TextLink href={action.href} className="mt-6 self-start">{action.label}</TextLink>}
    </div>
  );
}

export const textActionClass = "inline-flex min-h-touch items-center text-body underline decoration-border underline-offset-[6px] transition-colors duration-(--motion-fast) hover:decoration-foreground";

export function TextLink({ className, ...props }: React.ComponentProps<typeof NavLink>) {
  return <NavLink {...props} className={cn(textActionClass, className)} />;
}

export function ClosetError() {
  return <p role="alert" className="max-w-[44ch] text-body">Your closet could not be opened. Check that this browser allows sites to store data, then reload the page.</p>;
}
