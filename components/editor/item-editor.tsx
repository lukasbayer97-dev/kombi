"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { Choice } from "@/components/form/choice";
import { ConfirmDialog } from "@/components/form/confirm-dialog";
import { BackLink } from "@/components/navigation/back-link";
import { useNavigate } from "@/components/navigation/page-transition";
import { closet, ITEM_TYPES, PATTERNS, SEASONS, SUBTYPES, type Item, type ItemType, type Level, type NewItem, type Pattern, type Season, type Subtype } from "@/lib/data";
import { useItems } from "@/lib/data/use-closet";
import { colorName } from "@/lib/photo/color";
import { SUBTYPE_DEFAULTS, SUBTYPE_NAMES } from "@/lib/photo/defaults";
import { routes, SEASON_NAMES, TYPE_NAMES } from "@/lib/routes";
import { seasonOf } from "@/lib/seasons";
import { hasSize, sizesFor } from "@/lib/sizes";
import { cn } from "@/lib/utils";
import { PhotoEditor } from "./photo-editor";
import { usePhotos } from "./use-photos";

const LEVELS = ([1, 2, 3, 4, 5] as const).map((value) => ({ value, name: String(value) }));
const PATTERN_NAMES: Record<Pattern, string> = { solid: "Plain", striped: "Striped", checked: "Checked", printed: "Printed" };

const fieldClass = "block min-h-touch w-full rounded-none border-b border-input bg-transparent text-body outline-offset-4 placeholder:text-muted-foreground";

type Fields = Pick<NewItem, "type" | "subtype" | "color" | "pattern" | "formality" | "warmth" | "seasons"> & { secondaryColor: string; brand: string; size: string };
type Problem = "photo" | "seasons" | "photos-busy" | "save" | null;

function startFields(type: ItemType, season?: Season): Fields {
  const subtype = SUBTYPES[type][0];
  const defaults = SUBTYPE_DEFAULTS[subtype];
  const seasons = season && !defaults.seasons.includes(season) ? SEASONS.filter((s) => s === season || defaults.seasons.includes(s)) : defaults.seasons;
  return { type, subtype, ...defaults, seasons, color: "#8a8a88", secondaryColor: "#f1eee6", pattern: "solid", brand: "", size: "" };
}

/** Adds a piece, or edits the given one. */
export function ItemEditor({ item, startType = "top", startSeason, fromOutfit }: { item?: Item; startType?: ItemType; startSeason?: Season; /** The saved outfit the user came from. */ fromOutfit?: string }) {
  const navigate = useNavigate();
  const [fields, setFields] = useState<Fields>(() => (item ? { ...item, secondaryColor: item.secondaryColor ?? "#f1eee6", brand: item.brand ?? "", size: item.size ?? "" } : startFields(startType, startSeason)));
  /** Null while the name follows the color and the kind of piece. */
  const [ownName, setOwnName] = useState<string | null>(item?.name ?? null);
  const [touched, setTouched] = useState<ReadonlySet<keyof Fields>>(new Set(item ? (Object.keys(item) as (keyof Fields)[]) : []));
  const [problem, setProblem] = useState<Problem>(null);
  const [saving, setSaving] = useState(false);
  const [edited, setEdited] = useState(false);
  const [asking, setAsking] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [message, setMessage] = useState("");
  const top = useRef<HTMLHeadingElement>(null);
  const nameId = useId();
  const brandId = useId();
  const sizeId = useId();
  const items = useItems();
  /** Brands already in the closet, so they are written the same way. */
  const brands = items.status === "ready" ? [...new Set(items.data.flatMap(({ brand }) => brand ?? []))].sort() : [];

  const back = fromOutfit
    ? { href: routes.outfit(fromOutfit), label: "Outfits" }
    : startSeason
      ? { href: routes.closet(startSeason, item?.type ?? startType), label: `${SEASON_NAMES[startSeason]} ${TYPE_NAMES[item?.type ?? startType].toLowerCase()}` }
      : { href: routes.manage, label: "My closet" };

  const photos = usePhotos({ front: item?.frontPhoto, back: item?.backPhoto, side: item?.sidePhoto }, fields.subtype, (found) => {
    // Colors follow the photo until the user picks one.
    setFields((now) => ({
      ...now,
      color: touched.has("color") && !item ? now.color : found.main,
      secondaryColor: touched.has("secondaryColor") && !item ? now.secondaryColor : (found.second ?? now.secondaryColor),
    }));
  });

  const hasFront = photos.photos.front.status === "ready";
  const suggestedName = hasFront || touched.has("color") ? `${colorName(fields.color)} ${lower(SUBTYPE_NAMES[fields.subtype])}` : SUBTYPE_NAMES[fields.subtype];
  const name = ownName ?? suggestedName;
  const dirty = (edited || photos.changed) && !saving;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function set<Key extends keyof Fields>(key: Key, value: Fields[Key]) {
    setFields((now) => ({ ...now, [key]: value }));
    setTouched((now) => new Set(now).add(key));
    setEdited(true);
    setProblem(null);
  }

  /** Another kind of piece brings its usual values, except where the user chose their own. */
  function setKind(type: ItemType, subtype: Subtype) {
    const { formality, warmth, seasons } = SUBTYPE_DEFAULTS[subtype];
    setFields((now) => ({
      ...now, type, subtype,
      size: hasSize(type, subtype, now.size) ? now.size : "",
      formality: touched.has("formality") ? now.formality : formality,
      warmth: touched.has("warmth") ? now.warmth : warmth,
      seasons: touched.has("seasons") ? now.seasons : seasons,
    }));
    setEdited(true);
  }

  async function save(another: boolean) {
    if (saving) return;
    const states = Object.values(photos.photos);
    if (states.some(({ status }) => status === "working")) return setProblem("photos-busy");
    if (!hasFront && !item) return setProblem("photo");
    if (fields.seasons.length === 0) return setProblem("seasons");
    setProblem(null);
    setSaving(true);
    try {
      const [frontPhoto, backPhoto, sidePhoto] = await Promise.all([photos.save("front"), photos.save("back"), photos.save("side")]);
      const piece: NewItem = {
        name: name.trim() || suggestedName,
        type: fields.type, subtype: fields.subtype, color: fields.color, pattern: fields.pattern,
        secondaryColor: fields.pattern === "solid" ? undefined : fields.secondaryColor,
        formality: fields.formality, warmth: fields.warmth, seasons: fields.seasons,
        brand: fields.brand.trim() || undefined, size: fields.size || undefined,
        frontPhoto, backPhoto, sidePhoto,
      };
      if (item) await closet.updateItem(item.id, piece);
      else await closet.addItem(piece);
      // Asks the browser not to clear the closet when space runs low.
      void navigator.storage?.persist?.().catch(() => false);
      if (another) {
        photos.reset();
        setFields((now) => ({ ...startFields(now.type, startSeason), subtype: now.subtype, ...SUBTYPE_DEFAULTS[now.subtype] }));
        setOwnName(null);
        setTouched(new Set());
        setEdited(false);
        setMessage(`${piece.name} added.`);
        setSaving(false);
        window.scrollTo({ top: 0 });
        top.current?.focus({ preventScroll: true });
        return;
      }
      navigate(fromOutfit ? back.href : routes.closet(closetSeason(fields.seasons, startSeason), fields.type));
    } catch (error) {
      console.error("Could not save the piece", error);
      setSaving(false);
      setProblem("save");
    }
  }

  async function remove() {
    setAsking(false);
    if (!item) return;
    setSaving(true);
    try {
      await closet.removeItem(item.id);
      navigate(routes.closet(closetSeason(item.seasons, startSeason), item.type));
    } catch {
      setSaving(false);
      setProblem("save");
    }
  }

  return (
    <div className="px-gutter pb-section">
      <BackLink {...back} before={() => { if (dirty) setDiscarding(true); return !dirty; }} />
      <h1 ref={top} tabIndex={-1} className="text-title font-medium">{item ? "Edit" : "Add clothes"}</h1>
      <p role="status" className="min-h-6 text-body text-muted-foreground">{message}</p>

      <form noValidate className="mt-2 grid gap-x-16 gap-y-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" onSubmit={(event) => { event.preventDefault(); void save(false); }}>
        <div className="md:sticky md:top-6 md:self-start">
          <PhotoEditor control={photos} season={startSeason ?? fields.seasons[0] ?? "spring"} sample={item && !item.frontPhoto ? { ...item, ...fields } : undefined} error={problem === "photo" ? "Add a photo of the front first." : undefined} />
        </div>

        <div className="flex max-w-xl flex-col gap-6">
          <div>
            <label htmlFor={nameId} className="text-caption text-muted-foreground">Name</label>
            <input id={nameId} type="text" autoComplete="off" maxLength={60} value={name} onChange={(event) => { setOwnName(event.target.value); setEdited(true); }} onBlur={() => { if (!name.trim()) setOwnName(null); }} className={fieldClass} />
          </div>

          <Choice label="Type" options={ITEM_TYPES.map((value) => ({ value, name: TYPE_NAMES[value] }))} value={[fields.type]} onChange={(type) => setKind(type, SUBTYPES[type][0])} />
          <Choice label="Kind" options={SUBTYPES[fields.type].map((value) => ({ value: value as Subtype, name: SUBTYPE_NAMES[value] }))} value={[fields.subtype]} onChange={(subtype) => setKind(fields.type, subtype)} />
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <div>
              <label htmlFor={brandId} className="text-caption text-muted-foreground">Brand</label>
              <input id={brandId} type="text" list={`${brandId}-known`} autoComplete="off" maxLength={40} placeholder="Optional" value={fields.brand} onChange={(event) => set("brand", event.target.value)} className={fieldClass} />
              <datalist id={`${brandId}-known`}>{brands.map((brand) => <option key={brand} value={brand} />)}</datalist>
            </div>
            <div>
              <label htmlFor={sizeId} className="text-caption text-muted-foreground">Size</label>
              <div className="relative">
                <select id={sizeId} value={fields.size} onChange={(event) => set("size", event.target.value)} className={cn(fieldClass, "cursor-pointer appearance-none pr-6", !fields.size && "text-muted-foreground")}>
                  <option value="">Optional</option>
                  {fields.size && !hasSize(fields.type, fields.subtype, fields.size) && <option>{fields.size}</option>}
                  {sizesFor(fields.type, fields.subtype).map(({ label, sizes }) => <optgroup key={label} label={label}>{sizes.map((size) => <option key={size}>{size}</option>)}</optgroup>)}
                </select>
                <Icon name="down" className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>
          <Choice label="Pattern" options={PATTERNS.map((value) => ({ value, name: PATTERN_NAMES[value] }))} value={[fields.pattern]} onChange={(pattern) => set("pattern", pattern)} />

          <div className="flex flex-wrap gap-x-10 gap-y-4">
            <ColorField label="Main color" value={fields.color} onChange={(color) => set("color", color)} />
            {fields.pattern !== "solid" && <ColorField label="Second color" value={fields.secondaryColor} onChange={(color) => set("secondaryColor", color)} />}
          </div>

          <Choice label="Style" ends={["Casual", "Smart"]} options={LEVELS} value={[fields.formality]} onChange={(level: Level) => set("formality", level)} />
          <Choice label="Warmth" ends={["Light", "Warm"]} options={LEVELS} value={[fields.warmth]} onChange={(level: Level) => set("warmth", level)} />
          <Choice
            label="Seasons" multiple
            options={SEASONS.map((value) => ({ value, name: SEASON_NAMES[value] }))}
            value={fields.seasons}
            onChange={(season) => set("seasons", SEASONS.filter((s) => (s === season) !== fields.seasons.includes(s)))}
            error={problem === "seasons" ? "Choose at least one season." : undefined}
          />

          <div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" icon="check" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
              {!item && <Button variant="secondary" icon="plus" disabled={saving} onClick={() => void save(true)}>Save and add another</Button>}
              {item && <Button variant="quiet" icon="trash" disabled={saving} onClick={() => setAsking(true)}>Delete</Button>}
            </div>
            <p role="alert" className="min-h-6 text-body">
              {problem === "photo" && "Add a photo of the front first."}
              {problem === "photos-busy" && "Your photo is almost ready. Save again in a moment."}
              {problem === "save" && "This could not be saved. The browser may be out of space. Please try again."}
            </p>
          </div>
        </div>
      </form>

      <ConfirmDialog open={discarding} title="Leave without saving?" text="Your changes to this piece will be lost." confirm="Leave" cancel="Stay" onConfirm={() => { setDiscarding(false); navigate(back.href); }} onClose={() => setDiscarding(false)} />
      {item && <ConfirmDialog open={asking} title={`Delete ${lower(item.name)}?`} text="It also leaves your saved outfits. This cannot be undone." confirm="Delete" cancel="Keep it" onConfirm={() => void remove()} onClose={() => setAsking(false)} />}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  return (
    <label className="flex min-h-touch cursor-pointer items-center gap-3 text-body">
      <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="size-11 cursor-pointer appearance-none rounded-full border border-input bg-transparent p-1 [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0" />
      <span><span className="block text-caption text-muted-foreground">{label}</span>{colorName(value)}</span>
    </label>
  );
}

const lower = (text: string) => (text.startsWith("T-shirt") ? text : text.charAt(0).toLowerCase() + text.slice(1));

/** The season to return to: the one the user came from, today's, or the first that fits. */
function closetSeason(seasons: Season[], from?: Season): Season {
  const today = seasonOf(new Date());
  return [from, today].find((season): season is Season => season !== undefined && seasons.includes(season)) ?? seasons[0]!;
}
