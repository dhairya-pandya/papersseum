import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CharactersPlayground } from "./characters-playground";
import { ForgePlayground } from "./forge-playground";
import { HeroPlayground } from "./hero-playground";

// Dev-only and never prerendered for real, so a blocking render is fine here.
export const instant = false;

export const metadata: Metadata = { title: "Playground", robots: { index: false, follow: false } };

// Dev-only review pages. Each entry is one surface under design.
const ENTRIES = { characters: CharactersPlayground, forge: ForgePlayground, hero: HeroPlayground } as const;

const isEntry = (name: string): name is keyof typeof ENTRIES => Object.hasOwn(ENTRIES, name);

export function generateStaticParams() {
  return Object.keys(ENTRIES).map((name) => ({ name }));
}

export default async function PlaygroundPage({ params }: PageProps<"/playground/[name]">) {
  if (process.env.NODE_ENV === "production") notFound();
  const { name } = await params;
  if (!isEntry(name)) notFound();
  const Entry = ENTRIES[name];
  return <Entry />;
}
