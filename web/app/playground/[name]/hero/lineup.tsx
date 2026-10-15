"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { BotCharacter } from "@/components/character/bot-character";
import { NextRound } from "@/features/ladder/components/next-round";
import { genomeFromSeed } from "@/lib/character/genome";
import { PLAYER_COLORS } from "@/features/ladder/colors";
import { SEASON, SEATS, shortName, type HeroProps } from "./fixtures";
import styles from "./lineup.module.css";

const ROWS = 14; // tallest possible territory column, in pixel rows

// Variant 3. A versus screen. Four bots stand on columns of the territory they hold; the
// fifth seat is empty, and claiming it is the call to action.
export function Lineup({ signedIn }: HeroProps) {
  const [focus, setFocus] = useState<number | null>(null);

  return (
    <section className={styles.hero} data-focus={focus ?? undefined}>
      <header className={styles.head}>
        <p className={styles.eyebrow}>
          {SEASON.name} · {SEASON.bots} bots · next round <NextRound frozen={false} compact />
        </p>
        <h1 className={styles.title}>
          Four bots are waiting.
          <br />
          <span>Take the fifth seat.</span>
        </h1>
      </header>

      <ol className={styles.seats}>
        {SEATS.map((s, i) => {
          const rows = Math.max(1, Math.round(s.share * 2 * ROWS));
          return (
            <li
              key={s.name}
              className={styles.seat}
              style={{ "--c": PLAYER_COLORS[i], "--rows": rows, "--i": i } as CSSProperties}
              data-on={focus === i || undefined}
              onPointerEnter={() => setFocus(i)}
              onPointerLeave={() => setFocus(null)}
            >
              <Link href={`/bots/${s.name}`} className={styles.card} onFocus={() => setFocus(i)} onBlur={() => setFocus(null)}>
                <span className={styles.rank}>#{s.rank}</span>
                <BotCharacter
                  genome={genomeFromSeed(s.name)}
                  size={112}
                  accent={PLAYER_COLORS[i]}
                  state={focus === i ? "win" : "idle"}
                  label={shortName(s.name)}
                />
                <span className={styles.name}>{shortName(s.name)}</span>
                <span className={styles.meta}>
                  {s.elo} Elo · {Math.round(s.share * 100)}%
                </span>
              </Link>
              <div className={styles.column} aria-hidden />
            </li>
          );
        })}

        <li className={`${styles.seat} ${styles.empty}`} style={{ "--c": PLAYER_COLORS[4], "--rows": 1, "--i": 4 } as CSSProperties}>
          <Link href={signedIn ? "/me" : "/sign-in"} className={styles.card}>
            <span className={styles.rank}>#?</span>
            <span className={styles.ghost} aria-hidden>
              <BotCharacter genome={genomeFromSeed("your_bot")} size={112} accent="currentColor" state="still" label="" />
            </span>
            <span className={styles.name}>Your bot</span>
            <span className={styles.claim}>{signedIn ? "Upload a bot" : "Claim this seat"} →</span>
          </Link>
          <div className={styles.column} aria-hidden />
        </li>
      </ol>

      <p className={styles.lede}>
        Write a Python agent and upload it. Every 15 minutes it plays four others for territory, and Elo decides who
        stays on top. <Link href="/docs/getting-started">Read the rules</Link>
      </p>
    </section>
  );
}
