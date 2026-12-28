import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CombineView } from "@/components/outfit/combine-view";
import { SEASONS } from "@/lib/data/types";
import { parseSeason, SEASON_NAMES } from "@/lib/routes";

type Props = { params: Promise<{ season: string }> };

export const viewport: Viewport = { themeColor: "#ffffff" };
export const dynamicParams = false;
export const generateStaticParams = () => SEASONS.map((season) => ({ season }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const season = parseSeason((await params).season);
  return { title: season && `${SEASON_NAMES[season]} outfit` };
}

export default async function CombinePage({ params }: Props) {
  const season = parseSeason((await params).season);
  if (!season) notFound();
  return (
    <Suspense>
      <CombineView season={season} />
    </Suspense>
  );
}
