import type { Metadata } from "next";
import { ManageCloset } from "@/components/closet/manage-closet";

export const metadata: Metadata = { title: "My closet" };

export default function ManagePage() {
  return <ManageCloset />;
}
