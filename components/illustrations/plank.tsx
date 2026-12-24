/** The wooden shelf, in the same wood and light as the hangers. */
export function Plank() {
  return (
    <div aria-hidden="true" className="relative h-2.5">
      <div className="absolute inset-x-2 top-3 h-4 rounded-full bg-foreground/15 blur-[8px]" />
      <div className="absolute inset-0 rounded-[2px]" style={{ background: "linear-gradient(to bottom, color-mix(in oklab, sienna 45%, white), color-mix(in oklab, sienna 78%, black) 30%, color-mix(in oklab, sienna 55%, black))" }} />
      <div className="absolute inset-0 rounded-[2px] opacity-50" style={{ background: "repeating-linear-gradient(90deg, transparent 0 9px, rgb(0 0 0 / 0.14) 14px, transparent 23px, rgb(255 255 255 / 0.1) 31px, transparent 37px)" }} />
    </div>
  );
}
