import type { Metadata } from "next";
import { OutfitList } from "@/components/outfit/outfit-list";

export const metadata: Metadata = { title: "Outfits" };

export default function OutfitsPage() {
  return <OutfitList />;
}
