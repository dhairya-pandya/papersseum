import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Placeholder } from "@/components/placeholder";
import { ARTBOARDS, Artboard, type Tone } from "@/features/marketing/components/artboards";
import { getPosterRoster } from "@/features/marketing/roster";
import styles from "./playground.module.css";

export const metadata: Metadata = { title: "Playground", robots: { index: false, follow: false } };

const PREVIEW_WIDTH = 904;

// Dev-only. Marketing artboards at their export size, built from the live ladder's bots.
// ?only=<id> renders one artboard at 1:1 for a node screenshot; ?tone=dark flips every board.
export default function Playground({ searchParams }: PageProps<"/playground">) {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={<Placeholder lines={8} />}>
      <Boards searchParams={searchParams} />
    </Suspense>
  );
}

async function Boards({ searchParams }: { searchParams: PageProps<"/playground">["searchParams"] }) {
  const { tone: rawTone, only } = await searchParams;
  const tone: Tone = rawTone === "dark" ? "dark" : "light";
  const roster = await getPosterRoster();
  const solo = ARTBOARDS.find((a) => a.id === only);
  const href = (q: Record<string, string>) => `/playground?${new URLSearchParams({ tone, ...q })}`;

  if (solo) {
    return (
      <div className={styles.solo}>
        <p className={styles.crumbs}>
          <Link href={href({})}>All artboards</Link> · {solo.label} · {solo.width} × {solo.height}
        </p>
        <Artboard id={solo.id} roster={roster} tone={tone} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <h1>Marketing playground</h1>
          <p className="muted small">
            {ARTBOARDS.length} artboards at export size, previewed scaled. Open one at 1:1 and screenshot the node.
          </p>
        </div>
        <nav className={styles.tones} aria-label="Tone">
          {(["light", "dark"] as const).map((t) => (
            <Link key={t} href={`/playground?tone=${t}`} aria-current={t === tone ? "page" : undefined}>
              {t === "light" ? "Paper" : "Ink"}
            </Link>
          ))}
        </nav>
      </header>

      {roster.sample && (
        <p className="notice small">
          The ladder could not be read (or has fewer than five bots), so these use seeded sample bots. Start Supabase to use the real ones.
        </p>
      )}

      {ARTBOARDS.map((a) => (
        <section key={a.id} className={styles.item}>
          <div className={styles.itemHead}>
            <h2>{a.label}</h2>
            <span className="mono muted">{a.width} × {a.height}</span>
            <Link href={href({ only: a.id })}>Open 1:1</Link>
          </div>
          <div className={styles.preview} style={{ zoom: Math.min(1, PREVIEW_WIDTH / a.width) }}>
            <Artboard id={a.id} roster={roster} tone={tone} />
          </div>
        </section>
      ))}
    </div>
  );
}
