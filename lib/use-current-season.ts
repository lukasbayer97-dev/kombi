"use client";

import { useSyncExternalStore } from "react";
import type { Season } from "./data/types";
import { seasonOf } from "./seasons";

const subscribe = () => () => {};

/** Today's season. Null at first, because the pages are prebuilt. */
export const useCurrentSeason = () => useSyncExternalStore<Season | null>(subscribe, () => seasonOf(new Date()), () => null);
