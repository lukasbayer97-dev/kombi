import type { Metadata } from "next";
import { MessageScreen } from "@/components/closet/screens";
import { SEASONS } from "@/lib/data/types";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Combine" };
export const dynamicParams = false;
export const generateStaticParams = () => SEASONS.map((season) => ({ season }));

// Temporary: the combine flow arrives in step 4.
export default function CombinePage() {
  return <MessageScreen title="Combine" text="Outfit suggestions are not ready yet." action={{ href: routes.home, label: "Choose a season" }} />;
}
