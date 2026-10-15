import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { UiShowcase } from "./showcase";

export const metadata: Metadata = { title: "UI primitives", robots: { index: false } };

export default function UiPlaygroundPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiShowcase />;
}
