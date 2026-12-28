import type { Metadata } from "next";
import { OutfitsView } from "@/components/outfit/outfits-view";

export const metadata: Metadata = { title: "Outfits" };

export default async function OutfitPage({ params }: { params: Promise<{ id: string }> }) {
  return <OutfitsView id={decodeURIComponent((await params).id)} />;
}
