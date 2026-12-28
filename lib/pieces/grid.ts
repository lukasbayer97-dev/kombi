/**
 * The clothes grid has no edges: every square knows which piece belongs to it.
 * Each row starts further along the list, so the same piece never sits next to itself.
 */
const stepOf = (count: number) => (count < 4 ? 1 : count === 4 ? 2 : Math.ceil(count / 2) - 1);

export function indexAt(column: number, row: number, count: number) {
  return (((column + row * stepOf(count)) % count) + count) % count;
}

/** The square with this piece that is closest to a place, both in squares. */
export function nearest(index: number, count: number, place: { x: number; y: number }) {
  const [column, row] = [Math.floor(place.x), Math.floor(place.y)];
  let best = { column, row };
  let shortest = Infinity;
  for (let r = row - 2; r <= row + 2; r++) {
    for (let c = column - count; c <= column + count; c++) {
      const far = Math.hypot(c + 0.5 - place.x, r + 0.5 - place.y);
      if (far < shortest && indexAt(c, r, count) === index) [best, shortest] = [{ column: c, row: r }, far];
    }
  }
  return best;
}

export const squareSize = (width: number) => Math.round(Math.min(380, Math.max(230, width * 0.26)));
