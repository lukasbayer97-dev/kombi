import type { Metadata, Viewport } from "next";
import { OutfitsView } from "@/components/outfit/outfits-view";
import { WAVES } from "@/lib/skies";

export const metadata: Metadata = { title: "Outfits" };
export const viewport: Viewport = { themeColor: WAVES.outfits.at(-1) };

export default async function OutfitPage({ params }: { params: Promise<{ id: string }> }) {
  return <OutfitsView id={decodeURIComponent((await params).id)} />;
}
