import { describe, expect, it } from "vitest";
import { PLACEHOLDER_ITEMS } from "@/lib/data/placeholders";
import { SUBTYPES, type Subtype } from "@/lib/data/types";
import { labToHex, rgbToLab, toOklch } from "@/lib/oklab";
import { colorName, detectColors } from "./color";
import { SUBTYPE_DEFAULTS } from "./defaults";
import { adjust, CANVAS, place } from "./frame";
import { fillHoles, findPiece, firmUp } from "./mask";

function image(width: number, height: number, at: (x: number, y: number) => [number, number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(at(x, y), (y * width + x) * 4);
  return data;
}
const near = (a: string, b: string) => {
  const [x, y] = [a, b].map((hex) => toOklch(hex)) as [ReturnType<typeof toOklch>, ReturnType<typeof toOklch>];
  return Math.hypot((x.lightness - y.lightness) * 0.6, x.chroma - y.chroma) < 0.05;
};

describe("oklab", () => {
  it("converts back to the same color", () => {
    for (const { color } of PLACEHOLDER_ITEMS) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
      expect(labToHex(rgbToLab(r, g, b))).toBe(color);
    }
  });
});

describe("detectColors", () => {
  it("ignores the transparent background and shading", () => {
    const shaded = image(60, 60, (x, y) => (x < 15 ? [0, 255, 0, 0] : [52 - (y % 12), 67 - (y % 12), 90 - (y % 12), 255]));
    const { main, second } = detectColors(shaded)!;
    expect(near(main, "#2f3e55")).toBe(true);
    expect(second).toBeUndefined();
  });

  it("finds both colors of a striped piece, the larger one first", () => {
    const striped = image(60, 60, (_, y) => (y % 10 < 7 ? [233, 228, 216, 255] : [44, 58, 79, 255]));
    const { main, second } = detectColors(striped)!;
    expect(near(main, "#e9e4d8")).toBe(true);
    expect(near(second!, "#2c3a4f")).toBe(true);
  });

  it("sees a shaded light fabric as larger than its dark stripes", () => {
    const shaded = image(60, 60, (x, y) => (y % 10 < 7 ? [235 - x, 230 - x, 220 - x, 255] : [44, 58, 79, 255]));
    expect(toOklch(detectColors(shaded)!.main).lightness).toBeGreaterThan(0.7);
  });

  it("does not take buttons for a second color", () => {
    const shirt = image(60, 60, (x, y) => (x > 28 && x < 32 && y % 10 < 3 ? [20, 20, 20, 255] : [185, 202, 216, 255]));
    expect(detectColors(shirt)!.second).toBeUndefined();
  });

  it("returns nothing for an empty picture", () => {
    expect(detectColors(image(10, 10, () => [0, 0, 0, 0]))).toBeNull();
  });
});

it.each([["#f1eee6", "White"], ["#111111", "Black"], ["#808080", "Grey"], ["#2f3b4f", "Navy"], ["#b9cad8", "Light blue"], ["#d6c8ad", "Beige"], ["#4c3526", "Brown"], ["#5f6148", "Olive"], ["#c02020", "Red"], ["#2e7d3a", "Green"], ["#f0b0c0", "Pink"], ["#b08c5f", "Camel"]])("%s is called %s", (hex, name) => {
  expect(colorName(hex)).toBe(name);
});

describe("findPiece", () => {
  const solid = (inside: boolean): [number, number, number, number] => [90, 90, 90, inside ? 255 : 0];

  it("leaves out specks but keeps the second shoe", () => {
    const pixels = image(100, 100, (x, y) => solid((x >= 10 && x < 40 && y >= 50 && y < 80) || (x >= 60 && x < 85 && y >= 55 && y < 80) || (x < 3 && y < 3)));
    expect(findPiece(pixels, 100, 100)).toEqual({ x: 10, y: 50, width: 75, height: 30 });
  });

  it("finds nothing in an empty cut-out", () => {
    expect(findPiece(image(50, 50, () => [0, 0, 0, 30]), 50, 50)).toBeNull();
  });
});

it("makes pale cloth solid and clears the haze around it", () => {
  const pixels = new Uint8ClampedArray([1, 2, 3, 10, 1, 2, 3, 70, 1, 2, 3, 150, 1, 2, 3, 255]);
  firmUp(pixels);
  expect([pixels[3], pixels[11], pixels[15]]).toEqual([0, 255, 255]);
  expect(pixels[7]).toBeGreaterThan(80);
  expect(pixels[7]).toBeLessThan(180);
  expect(pixels[0]).toBe(1);
});

it("fills small holes, but not a handle or the space between the legs", () => {
  const hole = (x: number, y: number) => x >= 20 && x < 25 && y >= 20 && y < 25;
  const handle = (x: number, y: number) => x >= 40 && x < 70 && y >= 30 && y < 60;
  const legs = (x: number, y: number) => x >= 48 && x < 50 && y >= 80;
  const pixels = image(100, 100, (x, y) => [9, 9, 9, hole(x, y) || handle(x, y) || legs(x, y) ? 0 : 255]);
  fillHoles(pixels, 100, 100);
  const alpha = (x: number, y: number) => pixels[(y * 100 + x) * 4 + 3];
  expect([alpha(22, 22), alpha(50, 45), alpha(49, 90)]).toEqual([255, 0, 0]);
});

describe("placing", () => {
  const shapes = [{ width: 400, height: 500 }, { width: 900, height: 300 }, { width: 200, height: 900 }];
  const all = Object.values(SUBTYPES).flat() as Subtype[];

  it("keeps every piece on the canvas and centered, without stretching", () => {
    for (const subtype of all) for (const shape of shapes) {
      const box = place(subtype, shape);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(CANVAS.width);
      expect(box.y + box.height).toBeLessThanOrEqual(CANVAS.height);
      expect(box.x + box.width / 2).toBeCloseTo(100);
      expect(box.width / box.height).toBeCloseTo(shape.width / shape.height);
    }
  });

  it("hangs clothes by the top edge and stands shoes on the shelf, also when resized", () => {
    const [front, back] = shapes.map((shape) => adjust(place("shirt", shape), "shirt", 0.8, { x: 0, y: 0 }));
    expect(front!.y).toBeCloseTo(back!.y);
    const shoe = adjust(place("sneakers", shapes[0]!), "sneakers", 0.7, { x: 0, y: 0 });
    expect(shoe.y + shoe.height).toBeCloseTo(305);
  });

  it("moves by the offset", () => {
    const box = place("coat", shapes[0]!);
    expect(adjust(box, "coat", 1, { x: 5, y: -3 })).toMatchObject({ x: box.x + 5, y: box.y - 3 });
  });
});

it("every kind of clothing has at least one season", () => {
  for (const { seasons } of Object.values(SUBTYPE_DEFAULTS)) expect(seasons.length).toBeGreaterThan(0);
});
