"use client";

import { BotCharacter } from "@/components/character/bot-character";
import type { ArenaEvent } from "@/lib/arena/events";
import { genomeFromSeed } from "@/lib/character/genome";
import { PLAYER_COLORS } from "@/lib/colors";
import { clock } from "@/lib/replay-format";
import styles from "./arena-hud.module.css";

export type Hud = { frame: number; frames: number; coverage: number[] };

const FEED_FRAMES = 40; // an event stays in the feed for 4 s of match time
const FEED_MAX = 3;

const short = (name: string) => name.replace(/^house_/, "");

// Broadcast-style overlay in the empty corners around the circular arena:
// match clock, live kill/capture feed, and a stacked territory bar with the leader.
export function ArenaHud({ hud, events, names }: { hud: Hud; events: ArenaEvent[]; names: readonly string[] }) {
  const feed = events.filter((e) => e.frame <= hud.frame && hud.frame - e.frame < FEED_FRAMES).slice(-FEED_MAX).reverse();
  const leader = hud.coverage.reduce((best, c, i) => (c > hud.coverage[best] ? i : best), 0);
  const progress = hud.frames > 1 ? hud.frame / (hud.frames - 1) : 0;

  return (
    <div className={styles.hud} aria-hidden>
      <div className={styles.clock}>
        <span className={styles.rec} />
        <b>{clock(hud.frame)}</b>
        <span>/ {clock(hud.frames - 1)}</span>
        <i style={{ transform: `scaleX(${progress})` }} />
      </div>

      <ol className={styles.feed}>
        {feed.map((e) => (
          <li key={`${e.frame}-${e.kind}-${e.slot}`} style={{ "--c": PLAYER_COLORS[e.slot] } as React.CSSProperties}>
            {e.kind === "death" ? (
              <>
                <b>✕</b> {short(names[e.slot] ?? `seat ${e.slot + 1}`)} down
              </>
            ) : (
              <>
                <b>+{e.cells}</b> {short(names[e.slot] ?? `seat ${e.slot + 1}`)}
              </>
            )}
          </li>
        ))}
      </ol>

      <div className={styles.leader}>
        <BotCharacter genome={genomeFromSeed(names[leader] ?? "")} size={28} accent={PLAYER_COLORS[leader]} state="still" label="" />
        <div>
          <span>Leading</span>
          <b>
            {short(names[leader] ?? "")} {(hud.coverage[leader] * 100).toFixed(1)}%
          </b>
        </div>
      </div>

      <div className={styles.bar}>
        {hud.coverage.map((c, i) => (
          <span key={i} style={{ width: `${c * 100}%`, background: PLAYER_COLORS[i] }} />
        ))}
      </div>
    </div>
  );
}
