"use client";

import { useRef, useState } from "react";
import { ConfirmDialog } from "@/components/form/confirm-dialog";
import { Button, ButtonLink } from "@/components/ui/button";
import { closet } from "@/lib/data";
import { useItems } from "@/lib/data/use-closet";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ClosetError, textActionClass } from "./screens";

const pieces = (count: number) => `${count} ${count === 1 ? "piece" : "pieces"}`;

export function ManageCloset() {
  const items = useItems();
  const [message, setMessage] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const total = items.status === "ready" ? items.data.length : 0;
  const samples = items.status === "ready" ? items.data.filter((item) => item.placeholder).length : 0;

  async function clear() {
    setAsking(false);
    try {
      setMessage(`${pieces(await closet.clearPlaceholders())} cleared.`);
      heading.current?.focus(); // the button that opened the dialog is gone
    } catch {
      setMessage("The sample pieces could not be cleared. Please try again.");
    }
  }

  async function run(start: string, work: () => Promise<string>) {
    setBusy(true);
    setMessage(start);
    try {
      setMessage(await work());
    } catch (error) {
      const { BackupError } = await import("@/lib/data/backup");
      if (!(error instanceof BackupError)) console.error(error);
      setMessage(error instanceof BackupError ? error.message : "That did not work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const exportCloset = () => run("Preparing your file…", async () => {
    const { packCloset } = await import("@/lib/data/backup");
    const data = await closet.exportCloset();
    const url = URL.createObjectURL(await packCloset(data));
    const link = document.createElement("a");
    link.href = url;
    link.download = `closet-${new Date().toISOString().slice(0, 10)}.kombi`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return `${pieces(data.items.length)} exported.`;
  });

  const importCloset = (chosen: File) => run("Reading your file…", async () => {
    const { unpackCloset } = await import("@/lib/data/backup");
    const data = await unpackCloset(chosen);
    await closet.importCloset(data);
    void navigator.storage?.persist?.().catch(() => false);
    return `${pieces(data.items.length)} imported.`;
  });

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
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href={routes.add()} icon="plus">Add clothes</ButtonLink>
            {samples > 0 && <Button variant="secondary" icon="remove" onClick={() => setAsking(true)}>Clear sample pieces</Button>}
          </div>

          <h2 className="mt-10 text-body font-medium">Backup</h2>
          <p className="mt-1 max-w-[44ch] text-body text-muted-foreground">Your closet is stored only in this browser. Export it to keep a copy or to open it on another device.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {total > 0 && <Button variant="secondary" icon="download" disabled={busy} onClick={() => void exportCloset()}>Export</Button>}
            <Button variant="secondary" icon="upload" disabled={busy} onClick={() => file.current?.click()}>Import</Button>
          </div>
          <input ref={file} type="file" tabIndex={-1} aria-hidden="true" className="sr-only" onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ""; if (chosen) void importCloset(chosen); }} />
        </>
      )}
      <p role="status" className="mt-3 min-h-6 max-w-[44ch] text-body text-muted-foreground">{message}</p>
      <p className="mt-6 text-caption"><a href="https://github.com/lukasbayer97-dev/kombi" className={cn(textActionClass, "text-caption text-muted-foreground")}>Source code</a></p>

      <ConfirmDialog open={asking} title={`Clear ${pieces(samples)}?`} text="Only the samples go, also from saved outfits. Clothes you added stay. This cannot be undone." confirm="Clear samples" cancel="Keep them" onConfirm={() => void clear()} onClose={() => setAsking(false)} />
    </div>
  );
}
