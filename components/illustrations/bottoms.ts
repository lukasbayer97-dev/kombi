/**
 * Trousers and shorts for the clothing rail, drawn on its 200 x 310 canvas.
 * The waistband sits at y = 50, where the clips of the hanger hold it.
 */
type Leg = { hem: number; out: number; inside: number; crotch: number };

const TROUSERS: Leg = { hem: 296, out: 46, inside: 92, crotch: 138 };
const SHORTS: Leg = { hem: 178, out: 42, inside: 95, crotch: 134 };

const flip = (x: number) => 200 - x;

function body({ hem, out, inside, crotch }: Leg) {
  return `M58,50 C72,53 128,53 142,50 C144,62 147,84 149,108 L${flip(out)},${hem} C${flip(out) - 14},${hem + 4} ${flip(inside) + 12},${hem + 4} ${flip(inside)},${hem + 1} L101,${crotch} L99,${crotch} L${inside},${hem + 1} C${inside - 12},${hem + 4} ${out + 14},${hem + 4} ${out},${hem} L51,108 C53,84 56,62 58,50 Z`;
}

const WAISTBAND = "M58,50 C72,53 128,53 142,50 L143.6,63 C128,66 72,66 56.4,63 Z";
const loops = [68, 129].map((x) => ({ d: `M${x},50 L${x + 3},50 L${x + 3},66 L${x},66 Z`, t: -0.07 }));

function hemStitches({ hem, out, inside }: Leg) {
  const y = hem - 5;
  return [`M${out + 1},${y} C${out + 14},${y + 4} ${inside - 12},${y + 4} ${inside - 1},${y + 1}`, `M${flip(out) - 1},${y} C${flip(out) - 14},${y + 4} ${flip(inside) + 12},${y + 4} ${flip(inside) + 1},${y + 1}`];
}

function legFolds({ hem, out, inside, crotch }: Leg) {
  const mid = (out + inside) / 2;
  const left = [`M76,92 C74,${crotch} ${mid + 3},${(crotch + hem) / 2} ${mid},${hem - 3}`, `M96,${crotch - 14} C84,${crotch - 4} 74,${crotch - 2} 62,${crotch - 8}`, `M${inside - 2},${crotch + 22} C${inside - 5},${(crotch + hem) / 2} ${inside - 3},${hem - 24} ${inside - 5},${hem - 2}`];
  const right = [`M124,92 C126,${crotch} ${flip(mid) - 3},${(crotch + hem) / 2} ${flip(mid)},${hem - 3}`, `M104,${crotch - 14} C116,${crotch - 4} 126,${crotch - 2} 138,${crotch - 8}`, `M${flip(inside) + 2},${crotch + 22} C${flip(inside) + 5},${(crotch + hem) / 2} ${flip(inside) + 3},${hem - 24} ${flip(inside) + 5},${hem - 2}`];
  return [...left, ...right];
}

function views(leg: Leg) {
  return {
    front: {
      body: body(leg),
      sleeves: [],
      under: "M58,50 C72,44 128,44 142,50 C128,54 72,54 58,50 Z",
      ribs: [],
      panels: [{ d: WAISTBAND, t: 0.035 }, ...loops],
      seams: ["M56.4,63 C72,66 128,66 143.6,63", `M100,65 L100,${leg.crotch}`, "M71,65 C70,80 63,92 52.5,98", "M129,65 C130,80 137,92 147.5,98"],
      stitches: ["M108,66 L108,98 C108,108 105,114 101,117", "M73,66 C72,81 65,94 53,100", "M127,66 C128,81 135,94 147,100", ...hemStitches(leg)],
      folds: legFolds(leg),
      buttons: [[100, 57.5]],
    },
    back: {
      body: body(leg),
      sleeves: [],
      ribs: [],
      panels: [{ d: WAISTBAND, t: 0.035 }, ...loops, { d: "M98.5,50 L101.5,50 L101.5,66 L98.5,66 Z", t: -0.07 }, { d: "M64,88 L89,91 L88,113 L76,119 L64,112 Z", t: 0.03 }, { d: "M136,88 L111,91 L112,113 L124,119 L136,112 Z", t: 0.03 }],
      seams: ["M56.4,63 C72,66 128,66 143.6,63", `M100,65 L100,${leg.crotch}`, "M54.5,74 C70,80 88,84 100,84 C112,84 130,80 145.5,74"],
      stitches: ["M66,90 L87,92.5 L86.4,112 L76,117 L66,111 Z", "M134,90 L113,92.5 L113.6,112 L124,117 L134,111 Z", ...hemStitches(leg)],
      folds: legFolds(leg),
    },
  };
}

export const BOTTOMS_ART = { trousers: views(TROUSERS), shorts: views(SHORTS) };

export const BOTTOMS_SIDE = {
  trousers: { hem: TROUSERS.hem, long: true, hood: false, width: 0.23 },
  shorts: { hem: SHORTS.hem, long: false, hood: false, width: 0.25 },
} as const;

/** The piece seen from the side, as it rests on the rail. */
export function bottomsSideBody(kind: keyof typeof BOTTOMS_SIDE) {
  const { hem } = BOTTOMS_SIDE[kind];
  const spread = kind === "shorts" ? 4 : 0;
  return `M86,50 C92,52.5 108,52.5 114,50 C117,68 119.5,92 119,118 L${116 + spread},${hem} C109,${hem + 4} 93,${hem + 4} ${86 - spread},${hem} L82,118 C81.5,92 83,68 86,50 Z`;
}
