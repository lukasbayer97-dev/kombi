import type { Metadata } from "next";
import { Suspense } from "react";
import { AddItem } from "@/components/editor/pages";

export const metadata: Metadata = { title: "Add clothes" };

export default function AddPage() {
  return <Suspense><AddItem /></Suspense>;
}
