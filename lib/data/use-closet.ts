"use client";

import { useEffect, useState } from "react";
import { closet, type Item, type Outfit } from ".";

export type Loadable<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

function useWatched<T>(watch: (onChange: (data: T) => void, onError: (error: unknown) => void) => () => void): Loadable<T> {
  const [state, setState] = useState<Loadable<T>>({ status: "loading" });

  useEffect(() => {
    let stopped = false;
    let unsubscribe = () => {};
    const fail = (error: unknown) => {
      console.error("Could not open the closet", error);
      if (!stopped) setState({ status: "error" });
    };
    closet.prepare().then(() => {
      if (stopped) return;
      unsubscribe = watch((data) => setState({ status: "ready", data }), fail);
    }, fail);
    return () => {
      stopped = true;
      unsubscribe();
    };
  }, [watch]);

  return state;
}

export function useItems(): Loadable<Item[]> {
  return useWatched(closet.watchItems);
}

export function useOutfits(): Loadable<Outfit[]> {
  return useWatched(closet.watchOutfits);
}
