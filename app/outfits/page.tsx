import type { Metadata } from "next";
import { MessageScreen } from "@/components/closet/screens";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Outfits" };

// Saving arrives with the combine flow in step 4, the outfit view in step 6.
export default function OutfitsPage() {
  return <MessageScreen title="No saved outfits yet" text="Pick a piece from your closet and save what you combine with it. It will hang here." action={{ href: routes.home, label: "Choose a season" }} />;
}
