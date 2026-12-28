/** One set of thin line icons, drawn for this app. They always stand next to a word. */
const PATHS = {
  plus: "M8 2.5v11M2.5 8h11",
  check: "M2.8 8.6l3.4 3.4 7-7.6",
  shuffle: "M1.8 4.5h2.4c3.6 0 4 7 7.6 7h2.2M1.8 11.5h2.4c1.3 0 2.1-.9 2.7-2M9 6.4c.7-1.1 1.5-1.9 2.8-1.9h2.2M12 2.5l2 2-2 2M12 9.5l2 2-2 2",
  swap: "M2 5.5h11M10.3 2.8 13 5.5l-2.7 2.7M14 10.5H3M5.7 7.8 3 10.5l2.7 2.7",
  edit: "M3 13l.7-2.9 7.1-7.1a1.55 1.55 0 0 1 2.2 2.2l-7.1 7.1L3 13z",
  remove: "M4 4l8 8M12 4l-8 8",
  trash: "M2.8 4.5h10.4M6.3 4.3V2.8h3.4v1.5M4.2 4.7l.6 8.5h6.4l.6-8.5M6.9 7.2v3.5M9.1 7.2v3.5",
  forward: "M2.5 8h11M9.3 3.8 13.5 8l-4.2 4.2",
  back: "M13.5 8h-11M6.7 3.8 2.5 8l4.2 4.2",
  down: "M3.8 6.2 8 10.4l4.2-4.2",
  download: "M8 2.5v7.5M4.8 7.1 8 10.3l3.2-3.2M2.8 13.3h10.4",
  upload: "M8 10.5V3M4.8 5.9 8 2.7l3.2 3.2M2.8 13.3h10.4",
  photo: "M2 4.8h2.7l1.1-1.6h4.4l1.1 1.6H14v8.2H2zM10.3 8.7a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return <svg viewBox="0 0 16 16" aria-hidden="true" className={`size-4 shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>;
}
