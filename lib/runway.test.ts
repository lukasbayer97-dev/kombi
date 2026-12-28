import { describe, expect, it } from "vitest";
import { limitPlace, linePose, outfitAt, placeOf, placesAround, ringPose, settle, spring } from "./runway";

describe("ring", () => {
  it("puts the front outfit in the middle, sharp and tallest", () => {
    expect(ringPose(0, 900, 600)).toEqual({ x: 450, bottom: 34, scale: 1.08, blur: 0, opacity: 1, z: 1080 });
  });
  it("sends the others back, smaller and softer on both sides alike", () => {
    const [near, far, mirror] = [ringPose(1, 900, 600), ringPose(3, 900, 600), ringPose(-1, 900, 600)];
    expect(near.scale).toBeCloseTo(0.952, 2);
    expect(near.x / 900).toBeCloseTo(0.795, 2);
    expect(far.scale).toBeCloseTo(0.727, 2);
    expect(far.blur).toBeGreaterThan(near.blur);
    expect(mirror.x + near.x).toBeCloseTo(900);
    expect(ringPose(5, 900, 600).opacity).toBe(0);
  });
});

describe("line", () => {
  it("lets the outfit in front leave past the viewer", () => {
    expect(linePose(-1, 390).opacity).toBe(0);
    expect(linePose(-0.5, 390).scale).toBeGreaterThan(1);
    expect(linePose(1, 390).scale).toBeCloseTo(0.76);
  });
});

describe("places", () => {
  it("goes round forever, the short way", () => {
    expect(outfitAt(-1, 6)).toBe(5);
    expect(placeOf(5, 0, 6)).toBe(-1);
    expect(placeOf(1, 12, 6)).toBe(13);
    expect(placesAround(7, 4)).toHaveLength(11);
  });
  it("keeps one or two outfits still and never shows them twice", () => {
    expect(placesAround(0, 1)).toEqual([0]);
    expect(placesAround(1, 2)).toEqual([0, 1]);
    expect(placeOf(0, 1, 2)).toBe(0);
    expect(limitPlace(2, 2)).toBe(1);
    expect(limitPlace(-1, 2)).toBe(0);
  });
});

describe("motion", () => {
  it("arrives without overshooting", () => {
    const state = { at: 0, speed: 0 };
    let highest = 0;
    let arrived = false;
    for (let i = 0; i < 180 && !arrived; i++) {
      arrived = spring(state, 1, 1 / 60);
      highest = Math.max(highest, state.at);
    }
    expect(arrived).toBe(true);
    expect(highest).toBeLessThanOrEqual(1.0005);
  });
  it("moves one outfit per swipe on a phone and at most two on the ring", () => {
    const drag = { start: 3, now: 3.2, moved: -60, speed: -0.2, unit: 200 };
    expect(settle({ ...drag, ring: false })).toBe(4);
    expect(settle({ ...drag, moved: -10, speed: 0, ring: false })).toBe(3);
    expect(settle({ ...drag, now: 6, speed: -4, ring: true })).toBe(5);
    expect(settle({ ...drag, now: 3.1, speed: 0.4, ring: true })).toBe(2);
  });
});
