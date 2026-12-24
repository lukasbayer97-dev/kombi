/** More pieces than this would shrink them and force the carousel. */
export const PER_RAIL = 12;

export function pageOf<T>(all: T[], wanted: number) {
  const pages = Math.max(1, Math.ceil(all.length / PER_RAIL));
  const page = Math.min(pages, Math.max(1, Math.floor(wanted) || 1));
  const start = (page - 1) * PER_RAIL;
  const items = all.slice(start, start + PER_RAIL);
  return { items, page, pages, from: start + 1, to: start + items.length };
}
