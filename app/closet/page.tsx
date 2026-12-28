import type { Metadata, Viewport } from "next";
import { ManageCloset } from "@/components/closet/manage-closet";
import { WAVES } from "@/lib/skies";

export const metadata: Metadata = { title: "My closet" };
export const viewport: Viewport = { themeColor: WAVES.closet.at(-1) };

export default function ManagePage() {
  return <ManageCloset />;
}
