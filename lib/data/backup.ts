import { strFromU8, strToU8, unzip, zip, type AsyncZippable } from "fflate";
import type { ClosetData } from "./repository";
import { ITEM_TYPES, PATTERNS, SEASONS, SUBTYPES, type Item, type Outfit } from "./types";

/** A .kombi file is a zip with closet.json and the photos next to it. */
const FORMAT = 1;
const PHOTOS = ["frontPhoto", "backPhoto", "sidePhoto"] as const;

export class BackupError extends Error {}

export async function packCloset({ items, outfits }: ClosetData): Promise<Blob> {
  const files: AsyncZippable = {};
  const plain = await Promise.all(items.map(async (item) => {
    const photos: Record<string, { file: string; type: string }> = {};
    for (const key of PHOTOS) {
      const photo = item[key];
      if (!photo) continue;
      const file = `photos/${item.id}-${key}`;
      // Photos are compressed already.
      files[file] = [new Uint8Array(await photo.arrayBuffer()), { level: 0 }];
      photos[key] = { file, type: photo.type };
    }
    return { ...item, frontPhoto: undefined, backPhoto: undefined, sidePhoto: undefined, photos };
  }));
  files["closet.json"] = strToU8(JSON.stringify({ app: "kombi", format: FORMAT, exportedAt: Date.now(), items: plain, outfits }));
  const bytes = await new Promise<Uint8Array>((resolve, reject) => zip(files, (error, data) => (error ? reject(error) : resolve(data))));
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/zip" });
}

/** Reads a file and checks every field, so a broken one cannot damage the closet. */
export async function unpackCloset(file: Blob): Promise<ClosetData> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let content: Record<string, Uint8Array>;
  let data: unknown;
  try {
    content = await new Promise((resolve, reject) => unzip(bytes, (error, files) => (error ? reject(error) : resolve(files))));
    data = JSON.parse(strFromU8(content["closet.json"]!));
  } catch {
    throw new BackupError("This is not a Kombi closet file.");
  }
  if (!isRecord(data) || data.app !== "kombi" || !Array.isArray(data.items) || !Array.isArray(data.outfits)) throw new BackupError("This is not a Kombi closet file.");
  if (data.format !== FORMAT) throw new BackupError("This file comes from a newer version of Kombi. Reload the page and try again.");

  const items = data.items.map((raw) => readItem(raw, content));
  const known = new Set(items.map(({ id }) => id));
  const outfits = data.outfits.map(readOutfit).map((outfit) => ({ ...outfit, itemIds: outfit.itemIds.filter((id) => known.has(id)) })).filter(({ itemIds }) => itemIds.length > 0);
  return { items, outfits };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const isColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
const isLevel = (value: unknown): value is Item["formality"] => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 5;
const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T => list.some((entry) => entry === value);
const isTime = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

function check(valid: boolean): asserts valid {
  if (!valid) throw new BackupError("This closet file is damaged. Nothing was changed.");
}

function readItem(raw: unknown, content: Record<string, Uint8Array>): Item {
  check(isRecord(raw));
  const { id, name, createdAt, type, subtype, color, secondaryColor, pattern, formality, warmth, seasons, brand, size, placeholder, photos } = raw;
  check(isText(id) && isText(name) && isTime(createdAt) && isOneOf(ITEM_TYPES, type));
  check(isOneOf<Item["subtype"]>(SUBTYPES[type], subtype) && isColor(color) && (secondaryColor === undefined || isColor(secondaryColor)));
  check(isOneOf(PATTERNS, pattern) && isLevel(formality) && isLevel(warmth));
  check((brand === undefined || isText(brand)) && (size === undefined || isText(size)));
  check(Array.isArray(seasons) && seasons.length > 0 && seasons.every((season) => isOneOf(SEASONS, season)));
  const item: Item = { id, name, createdAt, type, subtype, color, pattern, formality, warmth, seasons: SEASONS.filter((season) => seasons.includes(season)) };
  if (secondaryColor) item.secondaryColor = secondaryColor;
  if (brand) item.brand = brand;
  if (size) item.size = size;
  if (placeholder === true) item.placeholder = true;
  if (isRecord(photos)) {
    for (const key of PHOTOS) {
      const photo = photos[key];
      if (photo === undefined) continue;
      check(isRecord(photo) && isText(photo.file) && isText(photo.type) && /^image\/(png|webp|jpeg)$/.test(photo.type));
      const bytes = Object.hasOwn(content, photo.file) ? content[photo.file] : undefined;
      check(bytes !== undefined);
      item[key] = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: photo.type });
    }
  }
  return item;
}

function readOutfit(raw: unknown): Outfit {
  check(isRecord(raw));
  const { id, itemIds, season, createdAt } = raw;
  check(isText(id) && Array.isArray(itemIds) && itemIds.every(isText) && isOneOf(SEASONS, season) && isTime(createdAt));
  return { id, itemIds, season, createdAt };
}
