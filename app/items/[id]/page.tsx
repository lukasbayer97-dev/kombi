import type { Metadata } from "next";
import { Suspense } from "react";
import { EditItem } from "@/components/editor/pages";

export const metadata: Metadata = { title: "Edit" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  return <Suspense><EditItem id={id} /></Suspense>;
}
