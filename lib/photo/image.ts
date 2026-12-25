import { detectColors } from "./color";
import { CANVAS, DENSITY } from "./frame";
import { fillHoles, findPiece, firmUp, type Box } from "./mask";

/** Longest side while working. More does not show on the canvas. */
const MAX_SIDE = 1600;

/** A picture cropped to the piece. */
export interface Picture { canvas: HTMLCanvasElement; url: string; box: Box; whole: { width: number; height: number } }

function draw(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot edit pictures.");
  context.imageSmoothingQuality = "high";
  paint(context);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The picture could not be saved."))), type, quality));
}

/** Opens a photo the right way up and at a workable size. Throws if the browser cannot read it. */
export async function openPhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = draw(bitmap.width * scale, bitmap.height * scale, (c) => c.drawImage(bitmap, 0, 0, c.canvas.width, c.canvas.height));
  bitmap.close();
  return toBlob(canvas, "image/png");
}

/**
 * Crops a cut-out to the piece. Null when nothing is left on it. Right after
 * the background was removed, pass the photo as well: it supplies the colors.
 */
export async function cropToPiece(cutout: Blob, photo?: Blob): Promise<Picture | null> {
  const bitmap = await createImageBitmap(cutout);
  const whole = { width: bitmap.width, height: bitmap.height };
  const full = draw(whole.width, whole.height, (c) => c.drawImage(bitmap, 0, 0));
  bitmap.close();
  if (photo) await solidify(full, photo);
  const shrink = Math.min(1, 320 / Math.max(whole.width, whole.height));
  const small = draw(whole.width * shrink, whole.height * shrink, (c) => c.drawImage(full, 0, 0, c.canvas.width, c.canvas.height));
  const found = findPiece(small.getContext("2d")!.getImageData(0, 0, small.width, small.height).data, small.width, small.height);
  if (!found) return null;
  const x = found.x / shrink;
  const y = found.y / shrink;
  const box = { x, y, width: Math.min(whole.width - x, found.width / shrink), height: Math.min(whole.height - y, found.height / shrink) };
  const canvas = draw(box.width, box.height, (c) => c.drawImage(full, -box.x, -box.y));
  return { canvas, url: URL.createObjectURL(await toBlob(canvas, "image/png")), box, whole };
}

/** Keeps only the outline of the cut-out and takes the piece itself from the photo. */
async function solidify(cutout: HTMLCanvasElement, photo: Blob) {
  const { width, height } = cutout;
  const context = cutout.getContext("2d")!;
  const mask = context.getImageData(0, 0, width, height);
  firmUp(mask.data);
  fillHoles(mask.data, width, height);
  const bitmap = await createImageBitmap(photo);
  context.clearRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const result = context.getImageData(0, 0, width, height);
  for (let i = 3; i < result.data.length; i += 4) result.data[i] = mask.data[i]!;
  context.putImageData(result, 0, 0);
}

export function colorsOf({ canvas }: Picture) {
  const scale = Math.min(1, 120 / Math.max(canvas.width, canvas.height));
  const small = draw(canvas.width * scale, canvas.height * scale, (c) => c.drawImage(canvas, 0, 0, c.canvas.width, c.canvas.height));
  return detectColors(small.getContext("2d")!.getImageData(0, 0, small.width, small.height).data);
}

/** Puts the piece on the transparent canvas that the closet stores. */
export function render({ canvas }: Picture, at: Box): Promise<Blob> {
  const result = draw(CANVAS.width * DENSITY, CANVAS.height * DENSITY, (c) => c.drawImage(canvas, at.x * DENSITY, at.y * DENSITY, at.width * DENSITY, at.height * DENSITY));
  // Browsers that cannot write WebP return a PNG, which works as well.
  return toBlob(result, "image/webp", 0.92);
}
