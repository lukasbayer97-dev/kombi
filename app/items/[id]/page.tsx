import type { Metadata } from "next";
import { MessageScreen } from "@/components/closet/screens";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Edit" };

// Temporary: editing arrives in step 5.
export default function EditPage() {
  return <MessageScreen title="Edit" text="Editing pieces is not ready yet." action={{ href: routes.home, label: "Choose a season" }} />;
}
