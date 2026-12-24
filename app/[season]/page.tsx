import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TypePicker } from "@/components/closet/type-picker";
import { SEASONS } from "@/lib/data/types";
import { parseSeason, SEASON_NAMES } from "@/lib/routes";

type Props = { params: Promise<{ season: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => SEASONS.map((season) => ({ season }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const season = parseSeason((await params).season);
  return { title: season && SEASON_NAMES[season] };
}

export default async function SeasonPage({ params }: Props) {
  const season = parseSeason((await params).season);
  if (!season) notFound();
  return <TypePicker season={season} />;
}
