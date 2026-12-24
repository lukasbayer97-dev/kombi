"use client";

import { useState } from "react";
import { closet, ITEM_TYPES, SEASONS, type Item, type ItemType } from "@/lib/data";
import { useItems } from "@/lib/data/use-closet";

const TYPE_NAMES: Record<ItemType, string> = { top: "Tops", bottom: "Bottoms", outerwear: "Outerwear", shoes: "Shoes", accessory: "Accessories" };
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Temporary page for reviewing step 1. The season screen replaces it in step 2. */
export function ClosetReview() {
  const items = useItems();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");

  async function clear() {
    setConfirming(false);
    try {
      const count = await closet.clearPlaceholders();
      setMessage(`${count} sample pieces cleared.`);
    } catch {
      setMessage("The sample pieces could not be cleared. Please try again.");
    }
  }

  const samples = items.status === "ready" ? items.data.filter((item) => item.placeholder).length : 0;

  return (
    <main className="mx-auto max-w-5xl px-gutter py-section">
      <h1 className="text-display font-medium">Kombi</h1>
      <p className="mt-4 max-w-[44ch] text-body text-muted-foreground">Step 1 review: type, color and the sample closet. This page is replaced in step 2.</p>

      {items.status === "loading" && <p className="mt-section text-body text-muted-foreground" role="status">Opening your closet…</p>}
      {items.status === "error" && <p className="mt-section text-body" role="alert">Your closet could not be opened. Check that this browser allows sites to store data, then reload.</p>}
      {items.status === "ready" && (
        <>
          {items.data.length === 0 && <p className="mt-section text-body text-muted-foreground">Your closet is empty.</p>}
          {ITEM_TYPES.map((type) => <TypeList key={type} type={type} items={items.data.filter((item) => item.type === type)} />)}
        </>
      )}

      <div className="mt-section flex min-h-touch flex-wrap items-center gap-x-6 gap-y-2 text-body">
        {samples > 0 && !confirming && <button type="button" className="min-h-touch underline underline-offset-4" onClick={() => setConfirming(true)}>Clear sample pieces</button>}
        {confirming && (
          <>
            <span>Clear {samples} sample pieces?</span>
            <button type="button" className="min-h-touch underline underline-offset-4" onClick={clear}>Clear them</button>
            <button type="button" className="min-h-touch text-muted-foreground" onClick={() => setConfirming(false)}>Keep them</button>
          </>
        )}
        <span role="status" className="text-muted-foreground">{message}</span>
      </div>
    </main>
  );
}

function TypeList({ type, items }: { type: ItemType; items: Item[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-section">
      <h2 className="text-title font-medium">{TYPE_NAMES[type]} <span className="text-muted-foreground">{items.length}</span></h2>
      <ul className="mt-6">
        {items.map((item) => (
          <li key={item.id} className="grid grid-cols-[3.5rem_1fr] items-center gap-x-4 border-t py-4 text-body md:grid-cols-[3.5rem_1fr_1fr_1fr]">
            <span aria-hidden="true" className="flex">
              <span className="size-8 rounded-full border" style={{ background: item.color }} />
              {item.secondaryColor && <span className="-ml-3 size-8 rounded-full border" style={{ background: item.secondaryColor }} />}
            </span>
            <span>{item.name}</span>
            <span className="col-start-2 text-muted-foreground md:col-start-auto">{SEASONS.filter((s) => item.seasons.includes(s)).map(capital).join(", ")}</span>
            <span className="col-start-2 text-muted-foreground md:col-start-auto">{item.pattern === "solid" ? "" : `${capital(item.pattern)} · `}Formality {item.formality} · Warmth {item.warmth}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
