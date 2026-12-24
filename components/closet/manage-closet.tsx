"use client";

import { useRef, useState } from "react";
import { closet } from "@/lib/data";
import { useItems } from "@/lib/data/use-closet";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ClosetError, textActionClass, TextLink } from "./screens";

const pieces = (count: number) => `${count} ${count === 1 ? "piece" : "pieces"}`;

export function ManageCloset() {
  const items = useItems();
  const [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const total = items.status === "ready" ? items.data.length : 0;
  const samples = items.status === "ready" ? items.data.filter((item) => item.placeholder).length : 0;

  function ask() {
    dialog.current?.showModal();
    keep.current?.focus(); // start on the safe choice
  }

  async function clear() {
    dialog.current?.close();
    try {
      setMessage(`${pieces(await closet.clearPlaceholders())} cleared.`);
      heading.current?.focus(); // the button that opened the dialog is gone
    } catch {
      setMessage("The sample pieces could not be cleared. Please try again.");
    }
  }

  return (
    <div className="flex flex-1 flex-col justify-center px-gutter pb-section pt-6">
      <h1 ref={heading} tabIndex={-1} className="text-title font-medium">My closet</h1>
      {items.status === "loading" && <p role="status" className="mt-3 text-body text-muted-foreground">Opening your closet…</p>}
      {items.status === "error" && <div className="mt-3"><ClosetError /></div>}
      {items.status === "ready" && (
        <>
          <p className="mt-3 max-w-[44ch] text-body text-muted-foreground">
            {total === 0 ? "Your closet is empty." : samples > 0 ? `${pieces(total)}, ${samples === total ? "all of them samples" : `${samples} of them samples`}.` : `${pieces(total)}.`}
          </p>
          <div className="mt-6 flex flex-wrap gap-x-8">
            <TextLink href={routes.add()}>Add clothes</TextLink>
            {samples > 0 && <button type="button" className={textActionClass} onClick={ask}>Clear sample pieces</button>}
          </div>
        </>
      )}
      <p role="status" className="mt-3 min-h-6 text-body text-muted-foreground">{message}</p>

      <dialog ref={dialog} aria-labelledby="clear-title" className="m-auto w-[min(26rem,calc(100vw-2.5rem))] rounded-lg border bg-background p-8 text-foreground backdrop:bg-background/80 backdrop:backdrop-blur-sm">
        <h2 id="clear-title" className="text-title font-medium">Clear {pieces(samples)}?</h2>
        <p className="mt-3 text-body text-muted-foreground">Only the samples go, also from saved outfits. Clothes you added stay. This cannot be undone.</p>
        <div className="mt-6 flex gap-8">
          <button type="button" className={textActionClass} onClick={clear}>Clear samples</button>
          <button type="button" ref={keep} className={cn(textActionClass, "no-underline")} onClick={() => dialog.current?.close()}>Keep them</button>
        </div>
      </dialog>
    </div>
  );
}
