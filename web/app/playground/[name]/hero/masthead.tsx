import Link from "next/link";
import { BoardReplay } from "@/features/replay/components/board-replay";
import { BotCharacter } from "@/components/character/bot-character";
import { NextRound } from "@/features/ladder/components/next-round";
import { ButtonLink } from "@/components/ui/button";
import { genomeFromSeed } from "@/lib/character/genome";
import { PLAYER_COLORS } from "@/features/ladder/colors";
import { SEASON, SEATS, shortName, type HeroProps } from "./fixtures";
import styles from "./masthead.module.css";

const WORD = "Papersseum";

// Variant 2. Editorial masthead: a meta rail, the name set edge to edge, and the live board
// placed as a captioned plate that overlaps the wordmark.
export function Masthead({ signedIn }: HeroProps) {
  return (
    <section className={styles.hero}>
      <dl className={styles.rail}>
        <div>
          <dt>No.</dt>
          <dd>01</dd>
        </div>
        <div>
          <dt>Season</dt>
          <dd>{SEASON.name}, live</dd>
        </div>
        <div>
          <dt>Host</dt>
          <dd>{SEASON.where}</dd>
        </div>
        <div>
          <dt>Next round</dt>
          <dd>
            <NextRound frozen={false} compact />
          </dd>
        </div>
      </dl>

      <h1 className={styles.word} aria-label={WORD}>
        {[...WORD].map((ch, i) => (
          <span key={i} aria-hidden style={{ animationDelay: `${120 + i * 45}ms` }}>
            {ch}
          </span>
        ))}
      </h1>

      <div className={styles.body}>
        <div className={styles.intro}>
          <p className={styles.kicker}>A bot arena for programmers</p>
          <p className={styles.lede}>
            Write a Python bot. Every fifteen minutes it plays four others for territory, and Elo keeps the score.
          </p>
          <div className={styles.actions}>
            <ButtonLink href={signedIn ? "/me" : "/sign-in"}>{signedIn ? "Upload a bot" : "Start building"}</ButtonLink>
            <Link href="/docs/getting-started">Read the rules</Link>
          </div>
          <ol className={styles.credits}>
            {SEATS.map((s, i) => (
              <li key={s.name}>
                <BotCharacter genome={genomeFromSeed(s.name)} size={28} accent={PLAYER_COLORS[i]} state="idle" label="" />
                <span>{shortName(s.name)}</span>
                <span className={styles.elo}>{s.elo}</span>
              </li>
            ))}
          </ol>
        </div>

        <figure className={`board ${styles.plate}`}>
          <BoardReplay />
          <figcaption>
            <span>Fig. 1. A live match, five seats</span>
            <span>{SEASON.bots} bots ranked</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
