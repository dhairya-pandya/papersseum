"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Broadcast } from "./hero/broadcast";
import { Lineup } from "./hero/lineup";
import { Masthead } from "./hero/masthead";
import styles from "./playground.module.css";

const VARIANTS = [
  { key: "broadcast", label: "1 Broadcast", note: "The board as the stage, split headline, lower third", Hero: Broadcast },
  { key: "masthead", label: "2 Masthead", note: "Editorial wordmark, meta rail, board as a captioned plate", Hero: Masthead },
  { key: "lineup", label: "3 Lineup", note: "Versus screen, territory columns, the empty fifth seat is the CTA", Hero: Lineup },
] as const;

function HeroSwitcher() {
  const params = useSearchParams();
  const initial = Math.max(0, VARIANTS.findIndex((v) => v.key === params.get("v")));
  const [index, setIndex] = useState(initial);
  const [signedIn, setSignedIn] = useState(false);
  const { Hero, note, key } = VARIANTS[index];

  const pick = (i: number) => {
    setIndex(i);
    window.history.replaceState(null, "", `?v=${VARIANTS[i].key}`);
  };

  return (
    <>
      <div className={styles.controls} role="toolbar" aria-label="Hero variant">
        <div className={styles.segmented}>
          {VARIANTS.map((v, i) => (
            <button key={v.key} type="button" aria-pressed={i === index} onClick={() => pick(i)}>
              {v.label}
            </button>
          ))}
        </div>
        <label>
          <input type="checkbox" checked={signedIn} onChange={(e) => setSignedIn(e.target.checked)} /> Signed in
        </label>
        <ThemeToggle />
        <span className={styles.note}>{note}</span>
      </div>
      <Hero key={key} signedIn={signedIn} />
    </>
  );
}

export function HeroPlayground() {
  return (
    <Suspense fallback={null}>
      <HeroSwitcher />
    </Suspense>
  );
}
