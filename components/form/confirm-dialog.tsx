"use client";

import { useEffect, useRef } from "react";
import { textActionClass } from "@/components/closet/screens";
import { cn } from "@/lib/utils";

/** Asks before something is removed for good. Starts on the safe answer. */
export function ConfirmDialog({ open, title, text, confirm, cancel, onConfirm, onClose }: {
  open: boolean;
  title: string;
  text: string;
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const safe = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      dialog.current?.showModal();
      safe.current?.focus();
    } else {
      dialog.current?.close();
    }
  }, [open]);

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={title} className="m-auto w-[min(26rem,calc(100vw-2.5rem))] rounded-lg border bg-background p-8 text-foreground backdrop:bg-background/80 backdrop:backdrop-blur-sm">
      <h2 className="text-title font-medium">{title}</h2>
      <p className="mt-3 text-body text-muted-foreground">{text}</p>
      <div className="mt-6 flex gap-8">
        <button type="button" className={textActionClass} onClick={onConfirm}>{confirm}</button>
        <button type="button" ref={safe} className={cn(textActionClass, "no-underline")} onClick={onClose}>{cancel}</button>
      </div>
    </dialog>
  );
}
