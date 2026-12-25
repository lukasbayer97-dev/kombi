export interface Box { x: number; y: number; width: number; height: number }

const SOLID = 100;
/** Parts smaller than this share of the largest one are leftovers of the background. */
const MIN_PART = 0.06;

/**
 * The box around the piece in a cut-out. Keeps separate large parts, such as
 * the second shoe, and leaves out specks. Null when there is no piece.
 */
export function findPiece(pixels: Uint8ClampedArray | Uint8Array, width: number, height: number): Box | null {
  const seen = new Uint8Array(width * height);
  const parts: { size: number; left: number; right: number; top: number; bottom: number }[] = [];
  const solid = (at: number) => pixels[at * 4 + 3]! >= SOLID;

  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || !solid(start)) continue;
    const part = { size: 0, left: width, right: 0, top: height, bottom: 0 };
    const stack = [start];
    seen[start] = 1;
    while (stack.length > 0) {
      const at = stack.pop()!;
      const x = at % width;
      const y = (at - x) / width;
      part.size++;
      part.left = Math.min(part.left, x);
      part.right = Math.max(part.right, x);
      part.top = Math.min(part.top, y);
      part.bottom = Math.max(part.bottom, y);
      const next = [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width];
      for (const n of next) {
        if (n < 0 || n >= seen.length || seen[n] || !solid(n)) continue;
        seen[n] = 1;
        stack.push(n);
      }
    }
    parts.push(part);
  }

  const largest = Math.max(0, ...parts.map(({ size }) => size));
  if (largest < width * height * 0.005) return null;
  const kept = parts.filter(({ size }) => size >= largest * MIN_PART);
  const x = Math.min(...kept.map(({ left }) => left));
  const y = Math.min(...kept.map(({ top }) => top));
  return { x, y, width: Math.max(...kept.map(({ right }) => right)) - x + 1, height: Math.max(...kept.map(({ bottom }) => bottom)) - y + 1 };
}

const GONE = 24;
const FULL = 120;

/**
 * Cloth is solid, but a cut-out can leave pale parts half see-through. Makes
 * those solid, clears the haze around the piece and keeps a soft edge.
 */
export function firmUp(pixels: Uint8ClampedArray | Uint8Array) {
  for (let i = 3; i < pixels.length; i += 4) {
    pixels[i] = Math.min(255, Math.max(0, Math.round(((pixels[i]! - GONE) / (FULL - GONE)) * 255)));
  }
}

/** Larger holes, up to this share of the piece, are real: a bag handle or the space under a sleeve. */
const MAX_HOLE = 0.05;

/** Fills small holes inside the piece, where the tool took pale cloth for background. */
export function fillHoles(pixels: Uint8ClampedArray | Uint8Array, width: number, height: number) {
  const seen = new Uint8Array(width * height);
  let solid = 0;
  for (let at = 0; at < seen.length; at++) {
    if (pixels[at * 4 + 3]! >= SOLID) {
      seen[at] = 1;
      solid++;
    }
  }
  for (let start = 0; start < seen.length; start++) {
    if (seen[start]) continue;
    const hole = [start];
    let open = false;
    seen[start] = 1;
    // The list grows while it is read.
    for (let i = 0; i < hole.length; i++) {
      const at = hole[i]!;
      const x = at % width;
      if (x === 0 || x === width - 1 || at < width || at >= seen.length - width) open = true;
      for (const next of [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
        if (next < 0 || next >= seen.length || seen[next]) continue;
        seen[next] = 1;
        hole.push(next);
      }
    }
    if (!open && hole.length <= solid * MAX_HOLE) for (const at of hole) pixels[at * 4 + 3] = 255;
  }
}
