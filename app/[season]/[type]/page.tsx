import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { ClosetView } from "@/components/closet/closet-view";
import { SEASONS } from "@/lib/data/types";
import { colorOf, typeGround } from "@/lib/skies";
import { parseSeason, parseType, SEASON_NAMES, TYPE_NAMES, TYPE_SLUG_LIST } from "@/lib/routes";

type Props = { params: Promise<{ season: string; type: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => SEASONS.flatMap((season) => TYPE_SLUG_LIST.map((type) => ({ season, type })));

async function read(params: Props["params"]) {
  const { season, type } = await params;
  return { season: parseSeason(season), type: parseType(type) };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const { season, type } = await read(params);
  return { themeColor: season && type && colorOf(typeGround(season, type)) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { season, type } = await read(params);
  return { title: season && type && `${SEASON_NAMES[season]} ${TYPE_NAMES[type].toLowerCase()}` };
}

export default async function ClosetPage({ params }: Props) {
  const { season, type } = await read(params);
  if (!season || !type) notFound();
  return <ClosetView season={season} type={type} />;
}
