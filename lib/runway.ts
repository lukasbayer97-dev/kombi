/**
 * Where saved outfits stand. On a wide screen they turn on a 3D ring, on a
 * phone they wait in a diagonal line. Every outfit has a place, a whole number
 * that keeps counting when the ring goes round again.
 */

export type Pose = { x: number; bottom: number; scale: number; blur: number; opacity: number; z: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Twelve places make a full circle. */
const STEP = Math.PI / 6;
/** The front outfit stands this much taller. */
const FRONT = 0.08;
export const RING_FLOOR = 34;

/** `slot` counts from the front: 0 is the front, 1 the next outfit to the right. */
export function ringPose(slot: number, width: number, height: number): Pose {
  const angle = clamp(slot * STEP, -Math.PI, Math.PI);
  const away = Math.abs(slot);
  const radius = 0.62 * width;
  const lens = 1.65 * width;
  const depth = lens / (lens + radius * (1 - Math.cos(angle)));
  const scale = depth * (1 + FRONT * clamp(1 - away, 0, 1));
  const horizon = 0.36 * height;
  return {
    x: 0.5 * width + radius * Math.sin(angle) * depth,
    bottom: height - (horizon + (height - RING_FLOOR - horizon) * depth),
    scale,
    blur: away <= 1 ? 1.8 * away : Math.min(1.8 + (away - 1) * 2, 6.5),
    opacity: clamp((Math.cos(angle) + 0.55) / 0.3, 0, 1),
    z: Math.round(scale * 1000),
  };
}

/** `slot` below 0 has walked past the viewer. */
export function linePose(slot: number, width: number): Pose {
  // Clothes laid out side by side are wider than a person, so the front stands closer to the middle than in the original.
  const front = 0.4;
  if (slot < 0) {
    const out = Math.min(-slot, 1.4);
    return { x: width * (front - 0.6 * out), bottom: 22 - 22 * out, scale: 1 + 0.14 * out, blur: 4 * Math.min(out, 1), opacity: Math.max(0, 1 - 1.05 * out), z: 1100 };
  }
  return {
    x: width * (front + 0.36 * slot),
    bottom: 22 + 22 * slot,
    scale: 0.76 ** slot,
    blur: Math.min(0.9 * slot, 3.2),
    opacity: slot <= 3 ? 1 - 0.13 * slot : Math.max(0, 0.61 * (4 - slot)),
    z: 1000 - Math.round(10 * slot),
  };
}

/** As tall as the stage allows, but on a narrow one not so wide that the outfits cover each other. */
export const figureHeight = (width: number, height: number, ring: boolean) =>
  Math.max(200, Math.round(ring ? Math.min((height - RING_FLOOR - 18) / (1 + FRONT), width * 1.25) : Math.min(height - 46, width * 1.45)));

/** One or two outfits stand still next to each other. A ring needs three. */
export const turns = (count: number) => count >= 3;

/** The places to draw around the front one. */
export function placesAround(front: number, count: number): number[] {
  if (!turns(count)) return Array.from({ length: count }, (_, i) => i);
  return Array.from({ length: 11 }, (_, i) => front - 5 + i);
}

export const outfitAt = (place: number, count: number) => ((place % count) + count) % count;

/** The place to move to for an outfit, the short way round. */
export function placeOf(index: number, front: number, count: number) {
  if (!turns(count)) return index;
  let distance = outfitAt(index - front, count);
  if (distance > count / 2) distance -= count;
  return front + distance;
}

export const limitPlace = (place: number, count: number) => (turns(count) ? place : clamp(place, 0, count - 1));

export type Spring = { at: number; speed: number };

const STIFFNESS = 95;
const DAMPING = 2 * Math.sqrt(STIFFNESS);

/** Moves towards the goal without overshooting. True once it has arrived. */
export function spring(state: Spring, goal: number, seconds: number) {
  for (let i = 0; i < 3; i++) {
    state.speed += (-STIFFNESS * (state.at - goal) - DAMPING * state.speed) * (seconds / 3);
    state.at += state.speed * (seconds / 3);
  }
  if (Math.abs(state.at - goal) > 0.0005 || Math.abs(state.speed) > 0.0005) return false;
  state.at = goal;
  state.speed = 0;
  return true;
}

/** Where a drag ends up. Speed is in pixels per millisecond. */
export function settle({ start, now, moved, speed, unit, ring }: { start: number; now: number; moved: number; speed: number; unit: number; ring: boolean }) {
  const from = Math.round(start);
  if (!ring) return Math.abs(moved) > 30 || Math.abs(speed) > 0.3 ? from - Math.sign(moved || speed) : from;
  let to = Math.round(now - (speed * 160) / unit);
  if (to === from && Math.abs(speed) > 0.3) to = from - Math.sign(speed);
  return clamp(to, from - 2, from + 2);
}
