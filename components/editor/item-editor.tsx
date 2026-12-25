"use client";

import { useEffect, useId, useRef, useState } from "react";
import { textActionClass } from "@/components/closet/screens";
import { Choice } from "@/components/form/choice";
import { ConfirmDialog } from "@/components/form/confirm-dialog";
import { useNavigate } from "@/components/navigation/page-transition";
import { closet, ITEM_TYPES, PATTERNS, SEASONS, SUBTYPES, type Item, type ItemType, type Level, type NewItem, type Pattern, type Season, type Subtype } from "@/lib/data";
import { colorName } from "@/lib/photo/color";
import { SUBTYPE_DEFAULTS, SUBTYPE_NAMES } from "@/lib/photo/defaults";
import { routes, SEASON_NAMES, TYPE_NAMES } from "@/lib/routes";
import { seasonOf } from "@/lib/seasons";
import { cn } from "@/lib/utils";
import { PhotoEditor } from "./photo-editor";
import { usePhotos } from "./use-photos";

const LEVELS = ([1, 2, 3, 4, 5] as const).map((value) => ({ value, name: String(value) }));
const PATTERN_NAMES: Record<Pattern, string> = { solid: "Plain", striped: "Striped", checked: "Checked", printed: "Printed" };

type Fields = Pick<NewItem, "type" | "subtype" | "color" | "pattern" | "formality" | "warmth" | "seasons"> & { secondaryColor: string };
type Problem = "photo" | "seasons" | "photos-busy" | "save" | null;

function startFields(type: ItemType, season?: Season): Fields {
  const subtype = SUBTYPES[type][0];
  const defaults = SUBTYPE_DEFAULTS[subtype];
  const seasons = season && !defaults.seasons.includes(season) ? SEASONS.filter((s) => s === season || defaults.seasons.includes(s)) : defaults.seasons;
  return { type, subtype, ...defaults, seasons, color: "#8a8a88", secondaryColor: "#f1eee6", pattern: "solid" };
}

/** Adds a piece, or edits the given one. */
export function ItemEditor({ item, startType = "top", startSeason }: { item?: Item; startType?: ItemType; startSeason?: Season }) {
  const navigate = useNavigate();
  const [fields, setFields] = useState<Fields>(() => (item ? { ...item, secondaryColor: item.secondaryColor ?? "#f1eee6" } : startFields(startType, startSeason)));
  /** Null while the name follows the color and the kind of piece. */
  const [ownName, setOwnName] = useState<string | null>(item?.name ?? null);
  const [touched, setTouched] = useState<ReadonlySet<keyof Fields>>(new Set(item ? (Object.keys(item) as (keyof Fields)[]) : []));
  const [problem, setProblem] = useState<Problem>(null);
  const [saving, setSaving] = useState(false);
  const [edited, setEdited] = useState(false);
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState("");
  const top = useRef<HTMLHeadingElement>(null);
  const nameId = useId();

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
      navigate(routes.closet(closetSeason(fields.seasons, startSeason), fields.type));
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
    <div className="px-gutter pb-section pt-2">
      <h1 ref={top} tabIndex={-1} className="text-title font-medium">{item ? "Edit" : "Add clothes"}</h1>
      <p role="status" className="min-h-6 text-body text-muted-foreground">{message}</p>

      <form noValidate className="mt-2 grid gap-x-16 gap-y-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" onSubmit={(event) => { event.preventDefault(); void save(false); }}>
        <div className="md:sticky md:top-6 md:self-start">
          <PhotoEditor control={photos} type={fields.type} subtype={fields.subtype} season={startSeason ?? fields.seasons[0] ?? "spring"} sample={item && !item.frontPhoto ? { ...item, ...fields } : undefined} error={problem === "photo" ? "Add a photo of the front first." : undefined} />
        </div>

        <div className="flex max-w-xl flex-col gap-6">
          <div>
            <label htmlFor={nameId} className="text-caption text-muted-foreground">Name</label>
            <input id={nameId} type="text" autoComplete="off" maxLength={60} value={name} onChange={(event) => { setOwnName(event.target.value); setEdited(true); }} onBlur={() => { if (!name.trim()) setOwnName(null); }} className="block min-h-touch w-full rounded-none border-b border-input bg-transparent text-body outline-offset-4" />
          </div>

          <Choice label="Type" options={ITEM_TYPES.map((value) => ({ value, name: TYPE_NAMES[value] }))} value={[fields.type]} onChange={(type) => setKind(type, SUBTYPES[type][0])} />
          <Choice label="Kind" options={SUBTYPES[fields.type].map((value) => ({ value: value as Subtype, name: SUBTYPE_NAMES[value] }))} value={[fields.subtype]} onChange={(subtype) => setKind(fields.type, subtype)} />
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
            <div className="flex flex-wrap gap-x-8">
              <button type="submit" disabled={saving} className={cn(textActionClass, "font-medium")}>{saving ? "Saving…" : "Save"}</button>
              {!item && <button type="button" disabled={saving} className={textActionClass} onClick={() => void save(true)}>Save and add another</button>}
              {item && <button type="button" disabled={saving} className={cn(textActionClass, "text-muted-foreground")} onClick={() => setAsking(true)}>Delete</button>}
            </div>
            <p role="alert" className="min-h-6 text-body">
              {problem === "photo" && "Add a photo of the front first."}
              {problem === "photos-busy" && "Your photo is almost ready. Save again in a moment."}
              {problem === "save" && "This could not be saved. The browser may be out of space. Please try again."}
            </p>
          </div>
        </div>
      </form>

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
