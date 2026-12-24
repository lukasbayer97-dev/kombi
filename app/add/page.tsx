import type { Metadata } from "next";
import { MessageScreen } from "@/components/closet/screens";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Add clothes" };

// Temporary: the upload arrives in step 5.
export default function AddPage() {
  return <MessageScreen title="Add clothes" text="Uploading your own photos is not ready yet. Until then, look around with the sample pieces." action={{ href: routes.home, label: "Choose a season" }} />;
}
