import type { Season } from "@/lib/data/types";
import { skyGradient } from "@/lib/skies";
import { cn } from "@/lib/utils";

/**
 * Marks where the sky shows on a screen. The painter in sky.tsx finds these
 * and moves its sheets there, so a sky travels from one screen to the next.
 */
export function SkySpot({ season, hour, strength = 1, soft = 1, fold = false, className }: {
  season: Season;
  /** 0 is early, 1 is evening: the lower colors rise. */
  hour: number;
  /** Keep this at 0.45 or below where text can stand on the sky, and use only the darkest text there. */
  strength?: number;
  /** Width of the faded edge in pixels. */
  soft?: number;
  /** Curves the sheet like folded paper. */
  fold?: boolean;
  className?: string;
}) {
  return <div aria-hidden="true" data-sky={season} data-hour={hour} data-strength={strength} data-soft={soft} data-fold={fold ? 1 : 0} className={cn("pointer-events-none", className)} style={{ "--sky": skyGradient(season), "--sky-strength": strength } as React.CSSProperties} />;
}
