import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { TypePicker } from "@/components/closet/type-picker";
import { SEASONS } from "@/lib/data/types";
import { SKIES } from "@/lib/skies";
import { parseSeason, SEASON_NAMES } from "@/lib/routes";

type Props = { params: Promise<{ season: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => SEASONS.map((season) => ({ season }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const season = parseSeason((await params).season);
  return { title: season && SEASON_NAMES[season] };
}

/** The bars of a phone's browser take the color of the page. */
export async function generateViewport({ params }: Props): Promise<Viewport> {
  const season = parseSeason((await params).season);
  return { themeColor: season && SKIES[season].wave.at(-1) };
}

export default async function SeasonPage({ params }: Props) {
  const season = parseSeason((await params).season);
  if (!season) notFound();
  return <TypePicker season={season} />;
}
