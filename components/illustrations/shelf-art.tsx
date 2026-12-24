import { useId } from "react";
import { FabricPattern, type PatternName } from "./fabric-pattern";

export type ShelfKind = "sneakers" | "loafers" | "boots" | "scarf" | "cap" | "belt" | "bag";

/** The lower part of the 200 x 310 photo canvas. Pieces stand on y = 305. */
export const SHELF_VIEW = { width: 200, height: 230, top: 80, ground: 305 } as const;

type Shape = {
  /** Outline, filled with the main color. */
  body: string;
  evenOdd?: boolean;
  /** Parts in a lighter (above 0) or darker (below 0) tone of the main color. */
  panels?: { d: string; t: number }[];
  /** Parts in the trim color, such as soles. */
  trims?: string[];
  metal?: string[];
  seams?: string[];
  stitches?: string[];
  folds?: string[];
  /** Thick lines in the main color, such as handles. */
  straps?: string[];
  pair?: boolean;
};

const SHAPES: Record<ShelfKind, Shape> = {
  sneakers: {
    pair: true,
    body: "M24,288 C20,264 21,242 27,227 C33,221 41,223 45,229 C53,236 62,238 71,233 L77,217 C82,213 91,213 95,217 L97,230 C106,243 119,253 134,259 C152,264 174,265 184,280 C187,285 187,288 185,290 Z",
    panels: [
      { d: "M22,264 C21,248 23,236 27,227 C32,222 37,224 39,228 C39,242 38,254 36,264 Z", t: -0.1 },
      { d: "M71,233 L77,217 C82,213 91,213 95,217 L97,230 C92,234 82,236 71,233 Z", t: -0.05 },
      { d: "M97,230 C106,243 119,253 134,259 L128,270 C110,264 92,252 82,235 Z", t: 0.05 },
      { d: "M150,262 C168,264 178,270 185,282 L186,290 L148,290 C144,280 145,270 150,262 Z", t: 0.03 },
    ],
    trims: ["M18,290 C18,285 22,284 28,284 C78,288 130,288 176,284 C184,284 190,288 190,294 C190,301 185,305 178,305 L29,305 C20,305 17,299 18,290 Z"],
    seams: ["M150,262 C145,270 144,280 148,287", "M36,264 L36,286", "M82,235 C92,252 110,264 128,270", "M20,297 C70,300 140,300 189,296"],
    stitches: ["M46,238 C58,250 76,262 92,284", "M153,265 C148,272 147,280 151,286"],
    folds: ["M120,262 C122,272 128,280 138,284", "M54,240 C60,254 58,270 52,284"],
    straps: [],
  },
  loafers: {
    pair: true,
    body: "M24,294 C19,276 20,258 27,247 C33,242 40,246 46,252 C62,263 84,263 98,250 C104,245 113,246 121,252 C142,266 172,266 184,282 C188,289 187,294 184,296 L24,296 Z",
    panels: [
      { d: "M98,250 C104,245 113,246 121,252 L138,262 C126,270 119,282 117,296 L92,296 C89,282 90,264 98,250 Z", t: -0.08 },
      { d: "M121,252 C142,266 166,265 178,276 C164,276 146,272 130,264 Z", t: 0.06 },
      { d: "M20,276 C20,262 22,253 27,247 L38,246 C40,262 38,280 36,296 L24,296 Z", t: -0.05 },
    ],
    trims: ["M20,294 L187,292 C191,296 188,302 182,303 L76,303 L74,305 L23,305 C19,302 18,298 20,294 Z"],
    seams: ["M130,264 C146,272 164,276 180,277", "M98,266 L114,266 L112,274 L98,274 Z", "M36,296 C38,280 40,262 38,246"],
    stitches: ["M96,254 C92,266 91,280 94,293", "M132,267 C146,275 162,279 178,281"],
    folds: ["M60,262 C64,274 62,284 58,294", "M140,270 C142,280 146,288 152,293"],
  },
  boots: {
    pair: true,
    body: "M26,292 C21,262 31,222 29,172 C44,167 71,167 86,172 C87,198 90,222 105,235 C126,247 168,244 184,270 C189,280 188,288 186,293 Z",
    panels: [
      { d: "M46,178 L70,178 C71,204 67,224 58,240 C49,226 45,204 46,178 Z", t: -0.18 },
      { d: "M150,250 C168,253 179,260 185,272 L187,293 L146,293 C142,276 143,262 150,250 Z", t: 0.03 },
      { d: "M29,172 C44,167 71,167 86,172 L86,177 C70,173 44,173 29,177 Z", t: -0.1 },
    ],
    trims: ["M23,290 L188,290 C192,295 189,303 183,303 L80,303 L76,300 L72,305 L25,305 C20,301 20,295 23,290 Z"],
    seams: ["M46,178 C45,204 49,226 58,240 C67,224 71,204 70,178", "M58,240 C62,258 62,276 58,290"],
    stitches: ["M43,178 C42,206 47,230 58,245 C69,230 74,206 73,178"],
    folds: ["M88,222 C98,236 112,244 126,246", "M96,238 C104,250 118,256 132,256", "M34,190 C32,224 30,256 32,286", "M112,262 C120,270 124,280 126,288"],
    straps: ["M56,172 C56,160 62,160 62,172"],
  },
  scarf: {
    body: "M24,240 C24,231 32,228 42,228 L160,228 C171,228 178,234 178,244 C178,249 176,252 173,254 C178,257 180,262 180,268 C180,273 178,277 175,279 C180,282 181,286 181,291 C181,300 174,305 163,305 L40,305 C28,305 21,300 21,291 C21,286 23,282 26,279 C23,277 21,273 21,268 C21,262 23,257 28,254 C25,252 24,247 24,240 Z",
    panels: [{ d: "M28,254 L173,254 L175,257 L26,257 Z", t: -0.3 }, { d: "M26,279 L175,279 L177,282 L24,282 Z", t: -0.3 }],
    seams: ["M28,254 C70,257 130,257 173,254", "M26,279 C70,282 130,282 175,279"],
    folds: ["M30,248 C70,251 130,251 172,248", "M28,274 C70,277 130,277 174,274", "M28,301 C70,304 130,304 174,301"],
    straps: [],
  },
  cap: {
    body: "M38,290 C32,250 58,220 98,220 C136,220 158,250 156,286 C124,298 74,300 38,290 Z",
    panels: [
      { d: "M98,220 C84,238 78,268 80,297 C62,296 48,293 38,290 C32,250 58,220 98,220 Z", t: -0.04 },
      { d: "M100,289 C120,280 142,279 156,282 C178,286 194,296 195,302 C195,305 192,305 188,305 C160,306 128,306 106,302 C96,299 94,293 100,289 Z", t: -0.08 },
    ],
    seams: ["M98,220 C84,238 78,268 80,297", "M98,220 C120,238 128,262 127,281", "M100,289 C120,280 142,279 156,282"],
    stitches: ["M108,293 C134,287 164,290 186,300", "M112,298 C136,293 160,296 178,302", "M42,285 C60,291 78,293 96,292"],
    folds: ["M56,240 C48,256 46,272 48,286", "M142,244 C148,256 150,268 149,280"],
    metal: ["M93,221 C93,217 103,217 103,221 C103,223 93,223 93,221 Z"],
  },
  belt: {
    evenOdd: true,
    body: "M92,209 C119,209 140,230 140,257 C140,284 119,305 92,305 C65,305 44,284 44,257 C44,230 65,209 92,209 Z M92,238 C81,238 73,246 73,257 C73,268 81,276 92,276 C103,276 111,268 111,257 C111,246 103,238 92,238 Z",
    panels: [{ d: "M92,305 L164,305 C166,305 166,296 164,296 L112,296 C106,302 99,305 92,305 Z", t: 0.02 }],
    seams: ["M92,218.5 C113.5,218.5 130.5,235.5 130.5,257 C130.5,278.5 113.5,295.5 92,295.5 C70.5,295.5 53.5,278.5 53.5,257 C53.5,235.5 70.5,218.5 92,218.5 Z", "M92,228 C108,228 121,241 121,257 C121,273 108,286 92,286 C76,286 63,273 63,257 C63,241 76,228 92,228 Z"],
    folds: ["M54,232 C62,220 76,213 92,213"],
    straps: ["M92,300.5 L166,300.5"],
    metal: ["M160,280 L186,280 C189,280 190,282 190,284 L190,301 C190,304 189,305 186,305 L160,305 Z M165,285 L165,300 L185,300 L185,285 Z"],
  },
  bag: {
    body: "M42,196 L158,196 L166,298 C166,303 163,305 158,305 L42,305 C37,305 34,303 34,298 Z",
    panels: [{ d: "M42,196 L158,196 L159,208 L41,208 Z", t: 0.04 }, { d: "M64,196 L76,196 L76,222 L64,222 Z", t: -0.05 }, { d: "M124,196 L136,196 L136,222 L124,222 Z", t: -0.05 }],
    seams: ["M41,208 L159,208", "M36,292 L164,292"],
    stitches: ["M43,205 L157,205", "M66,198 L74,220 M74,198 L66,220", "M126,198 L134,220 M134,198 L126,220"],
    folds: ["M54,214 C50,244 56,274 48,300", "M146,214 C150,244 144,274 152,300", "M96,216 C102,244 92,270 98,300"],
    straps: ["M70,204 C68,146 80,118 100,118 C120,118 132,146 130,204"],
  },
};

const mix = (color: string, amount: number) =>
  amount === 0 ? color : `color-mix(in oklab, ${color} ${Math.round((1 - Math.abs(amount)) * 100)}%, ${amount > 0 ? "white" : "black"})`;

const SOLE: Partial<Record<ShelfKind, (color: string) => string>> = {
  sneakers: () => "#f0ede6",
  loafers: (color) => mix(color, -0.55),
  boots: (color) => mix(color, -0.5),
};

/** Shoes and accessories, drawn like the garments on the rail. */
export function ShelfArt({ kind, color, pattern, patternColor, face = "front" }: { kind: ShelfKind; color: string; pattern?: PatternName; patternColor?: string; face?: "front" | "back" }) {
  const id = useId();
  const shape = SHAPES[kind];
  const url = (name: string) => `url(#${id}${name})`;
  const trim = SOLE[kind]?.(color) ?? mix(color, -0.3);
  const rule = shape.evenOdd ? "evenodd" : undefined;

  const drawn = (
    <>
      {shape.straps?.map((d) => (
        <g key={d} fill="none" strokeLinecap="round">
          <path d={d} stroke={mix(color, -0.14)} strokeWidth="8" />
          <path d={d} stroke="white" strokeOpacity="0.14" strokeWidth="2" transform="translate(-1.6 -1)" />
        </g>
      ))}
      <path d={shape.body} fill={color} fillRule={rule} />
      <g clipPath={url("body")}>
        {shape.panels?.map(({ d, t }) => <path key={d} d={d} fill={mix(color, t)} />)}
        <FabricPattern name={pattern} color={patternColor} view="front" placed={false} />
      </g>
      {/* The brim of a cap reaches past its crown. */}
      {kind === "cap" && <path d={shape.panels![1]!.d} fill={mix(color, -0.08)} />}
      {shape.trims?.map((d) => <path key={d} d={d} fill={trim} />)}
      <g clipPath={url("all")}>
        <g filter={url("soft")} fill="none" strokeLinecap="round">
          {shape.folds?.map((d) => <path key={d} d={d} stroke="black" strokeOpacity="0.2" strokeWidth="4" />)}
          {shape.folds?.map((d) => <path key={`${d}-hi`} d={d} stroke="white" strokeOpacity="0.12" strokeWidth="2" transform="translate(2.2 -1)" />)}
          <path d={shape.body} stroke="black" strokeOpacity="0.24" strokeWidth="5" />
        </g>
        <rect y="80" width="200" height="230" fill={url("light")} />
        <rect y="80" width="200" height="230" filter={url("grain")} opacity="0.14" style={{ mixBlendMode: "multiply" }} />
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {shape.seams?.map((d) => <path key={d} d={d} stroke="black" strokeOpacity="0.26" strokeWidth="0.9" />)}
        {shape.stitches?.map((d) => <path key={d} d={d} stroke={mix(color, 0.4)} strokeOpacity="0.6" strokeWidth="0.7" strokeDasharray="1.8 1.5" />)}
        {kind === "sneakers" && [0, 1, 2, 3].map((i) => <path key={i} d={`M${92 + i * 9},${241 + i * 6} L${103 + i * 9},${233 + i * 6}`} stroke={mix(color, 0.5)} strokeWidth="2.6" />)}
        {kind === "scarf" && Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${181 - (i === 0 ? 1 : 0)},${285 + i * 1.7} l8,${(i % 3) - 0.5}`} stroke={mix(color, i % 2 ? -0.1 : 0.1)} strokeWidth="1.2" />)}
      </g>
      {shape.metal?.map((d) => <path key={d} d={d} fill={kind === "cap" ? mix(color, 0.1) : url("metal")} fillRule="evenodd" stroke="black" strokeOpacity="0.2" strokeWidth="0.5" />)}
    </>
  );

  return (
    <svg aria-hidden="true" viewBox={`0 ${SHELF_VIEW.top} ${SHELF_VIEW.width} ${SHELF_VIEW.height}`} className="absolute inset-0 size-full overflow-visible" style={{ transform: face === "back" ? "scaleX(-1)" : undefined }}>
      <defs>
        <clipPath id={`${id}body`}><path d={shape.body} clipRule={rule} /></clipPath>
        <clipPath id={`${id}all`}>
          <path d={shape.body} clipRule={rule} />
          {shape.trims?.map((d) => <path key={d} d={d} />)}
          {kind === "cap" && <path d={shape.panels![1]!.d} />}
        </clipPath>
        <linearGradient id={`${id}light`} gradientUnits="userSpaceOnUse" x1="70" x2="120" y1="180" y2="312">
          <stop offset="0" stopColor="white" stopOpacity="0.16" />
          <stop offset="0.4" stopColor="white" stopOpacity="0.02" />
          <stop offset="0.7" stopColor="black" stopOpacity="0.06" />
          <stop offset="1" stopColor="black" stopOpacity="0.26" />
        </linearGradient>
        <linearGradient id={`${id}metal`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="white" />
          <stop offset="0.5" stopColor="color-mix(in oklab, gray 45%, white)" />
          <stop offset="1" stopColor="color-mix(in oklab, gray 75%, black)" />
        </linearGradient>
        <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" /></filter>
        <filter id={`${id}grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer><feFuncA type="table" tableValues="0 0.55" /></feComponentTransfer>
        </filter>
      </defs>
      {shape.pair && <g transform="translate(14 -11) scale(0.95)" style={{ transformOrigin: "100px 305px", transformBox: "view-box", filter: "brightness(0.78)" }}>{drawn}</g>}
      <g transform={shape.pair ? "translate(-8 0)" : undefined}>{drawn}</g>
    </svg>
  );
}
