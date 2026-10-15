import { BoardReplay } from "@/features/replay/components/board-replay";
import { NextRound } from "@/features/ladder/components/next-round";
import { ButtonLink } from "@/components/ui/button";
import { SEASON, type HeroProps } from "./fixtures";
import styles from "./broadcast.module.css";

// Variant 1. The board is the stage, framed like a broadcast feed: registration marks on the
// square, its cell grid running out into the page, the headline split across it, and the
// season facts in a lower third.
export function Broadcast({ signedIn }: HeroProps) {
  return (
    <section className={styles.hero}>
      <div className={styles.grid} aria-hidden />

      <div className={styles.stage}>
        <h1 className={styles.title}>
          <span className={styles.left}>Write a bot.</span>
          <span className={styles.right}>
            Take the board.
            <small className={styles.lede}>A Python agent, four rivals, a new match every 15 minutes.</small>
          </span>
        </h1>
        <figure className={`board ${styles.board}`}>
          <BoardReplay />
          <i className={styles.mark} data-c="tl" aria-hidden />
          <i className={styles.mark} data-c="tr" aria-hidden />
          <i className={styles.mark} data-c="bl" aria-hidden />
          <i className={styles.mark} data-c="br" aria-hidden />
        </figure>
      </div>

      <footer className={styles.third}>
        <p className={styles.live}>
          <i aria-hidden />
          {SEASON.name} on air
        </p>
        <dl className={styles.facts}>
          <div>
            <dt>Next round</dt>
            <dd>
              <NextRound frozen={false} compact />
            </dd>
          </div>
          <div>
            <dt>Bots</dt>
            <dd>{SEASON.bots}</dd>
          </div>
          <div>
            <dt>Matches</dt>
            <dd>{SEASON.matches.toLocaleString("en-IN")}</dd>
          </div>
        </dl>
        <ButtonLink href={signedIn ? "/me" : "/sign-in"}>{signedIn ? "Upload a bot" : "Enter the arena"}</ButtonLink>
      </footer>
    </section>
  );
}
